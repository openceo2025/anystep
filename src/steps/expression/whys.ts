/* 「なぜ？」の説明。どれも、その問題の数を使って書く。画面には依存しない。
 *
 * 組み立ては、いつも同じ：図（長さ・面積・タイル）で意味を見せる → 式でたしかめる → 数を入れて、まちがいの式と比べる。
 * 「きまりだから」で終わらせない。数を入れて値がちがえば、まちがいだと自分でも気づける。 */
import { Q, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { coefSum, plainMx, termMx, type Term } from '../../kit/algebra.ts';
import { why, tsu } from '../../kit/build.ts';
import { pickEnv, type Env } from '../../kit/fracexp.ts';
import { calc, calc0, ctr, lineWidth, type Line } from '../../kit/line.ts';
import type { Why, WhyBlock } from '../../kit/theme.ts';
import { plain } from '../../math/m.ts';
import { coefMx, nMx, pMx, qnum } from '../../math/num.ts';
import { monoDeg, monoMx, norm, pval, pvars, type Poly } from '../../math/poly.ts';
import { areaPlay, kindBars, lengthArea, likeBars, minusBars, partBar, recipBars, shareScenes, tilePairs, unlikeBars } from './figs.ts';

export const polyT = (ts: readonly Term[]): Poly => norm(ts.map((t) => ({ c: t.c, m: t.m })));
/** かける相手として書く項。負なら（ ）をつける */
export const parT = (t: Term): string => (t.c.n < 0 ? `(${termMx(t)})` : termMx(t));
const parK = (k: Rat, dec: boolean = false): string => pMx(k, dec);
const scale = (ts: readonly Term[], k: Rat): Term[] => ts.map((t) => ({ ...t, c: qmul(t.c, k), over: false }));
const isI = (r: Rat): boolean => r.d === 1;
const short = (ls: Line[]): boolean => ls.every((l) => lineWidth(l) <= 22);

/** 文字に数を入れて、正しい式とまちがいの式を比べる文。値がどれも整数で、まちがいだけがちがう値になる数を選ぶ */
export function compareText(from: { mx: string; p: Poly }, ok: string, bad?: { mx: string; p: Poly }): string | null {
  const vs = [...new Set([...pvars(from.p), ...(bad ? pvars(bad.p) : [])])];
  if (!vs.length) return null;
  const good = (e: Env): boolean => {
    if (!isI(pval(from.p, e))) return false;
    if (!bad) return true;
    const w = pval(bad.p, e);
    return isI(w) && !qeq(w, pval(from.p, e));
  };
  /* 条件に合わない数は、目印の値（1/997）にして、えらばれないようにする */
  const r = pickEnv(vs, (e) => (good(e) ? pval(from.p, e) : Q(1, 997)), (v) => v.d !== 997);
  if (!r) return null;
  const head = `${r.text} を入れて、たしかめよう。\n`;
  const a = `$${from.mx}$ は $${nMx(r.v)}$、$${ok}$ も $${nMx(r.v)}$ で同じ。`;
  if (!bad) return head + a;
  return `${head}${a}でも $${bad.mx}$ は $${nMx(pval(bad.p, r.env))}$ で、ちがう値になる。`;
}
const cmp = (from: readonly Term[] | { mx: string; p: Poly }, ok: readonly Term[] | string, bad?: readonly Term[]): WhyBlock[] => {
  const f = 'mx' in from ? from : { mx: plainMx(from), p: polyT(from) };
  const t = compareText(f, typeof ok === 'string' ? ok : plainMx(ok), bad ? { mx: plainMx(bad), p: polyT(bad) } : undefined);
  return t ? [{ text: t }] : [];
};
const titleOr = (t: string, or: string): string => ([...plain2(t)].length <= 33 ? t : or);
const plain2 = (t: string): string => t.replace(/\$([^$]*)\$/g, (_, m: string) => plain(m));

/* ---- まとめる ---- */

/** 項をならべかえてもよいわけ */
export function whyGather(ts: readonly Term[], g: readonly Term[]): Why {
  const add = (a: readonly Term[]): string => a.map((t, i) => (i ? '+' : '') + (i ? parT(t) : termMx(t))).join('');
  /* 負の項が無いと、同じ行がくり返しになるので、はぶく */
  const rows = [plainMx(ts), add(ts), add(g), plainMx(g)].filter((v, i, a) => !i || v !== a[i - 1]);
  const long: Line[] = rows.map((v, i) => (i ? calc(v) : calc0(v))),
    few: Line[] = [calc0(plainMx(ts)), calc(plainMx(g))];
  return why(
    'なぜ、項をならべかえていいの？',
    '式は、**項のたし算**。たし算は、ならべる順番を変えても、答えが同じ。',
    [{ lines: short(long) ? long : few, note: '符号は、うしろの数や文字の「持ちもの」。いっしょに動かす' }, ...cmp(ts, g)],
    '動かすときに、前の符号を置いていかないこと。',
  );
}
/** 2x＋3x が 5x になるわけ */
export function whyLike(g: readonly Term[], r: Term): Why {
  const l = monoMx(r.m),
    [a, b] = g;
  const ints = g.length === 2 && isI(a.c) && isI(b.c),
    two = ints && a.c.n > 0;
  const n = (t: Term): string => `${plain(nMx(qabs(t.c), !!t.dec))}個分`;
  const s = plainMx(g),
    out = termMx(r);
  const rule = two
    ? b.c.n > 0
      ? `$${termMx(a)}$ は $${l}$ が${n(a)}、$${termMx(b)}$ は $${l}$ が${n(b)}。あわせると、$${l}$ が **${n(r)}**。`
      : `$${termMx(a)}$ は $${l}$ が${n(a)}。そこから${n(b)}をひくと、${r.c.n > 0 ? `残りは **${n(r)}**` : r.c.n === 0 ? '**1個も残らない**' : `**${n(r)}足りない**`}。`
    : ints
      ? b.c.n < 0
        ? `$${termMx(a)}$ は $-${l}$ が${n(a)}、$${termMx(b)}$ は $-${l}$ が${n(b)}。あわせると、$-${l}$ が **${n(r)}**。`
        : `$-${l}$ が${n(a)}と、$${l}$ が${n(b)}。1個ずつ打ち消し合うので、${r.c.n === 0 ? '**1個も残らない**' : `残りは $${r.c.n < 0 ? '-' : ''}${l}$ が **${n(r)}**`}。`
      : `数えているのは「$${l}$ が何個分か」。だから、**係数どうし**を計算して、$${l}$ はそのまま残す。`;
  /* 正の項から始まるときは、長さの分かる帯で。そのほかは、正負のタイルで見せる */
  const bars = two ? likeBars(a.c.n, b.c.n, l) : null;
  const pair = bars ?? (ints ? tilePairs(a.c.n, b.c.n, l) : null);
  const note = bars
    ? b.c.n > 0
      ? `$${l}$ がどんな長さでも、いつも成り立つ`
      : `$${termMx(b)}$ は、$${l}$ の帯を ${plain(nMx(qabs(b.c)))}本とること`
    : ints && a.c.n < 0 === b.c.n < 0
      ? 'タイルの向きが同じなので、枚数がふえる'
      : '重なったタイルは、打ち消し合って $0$ になる';
  const sq: Poly = [{ c: r.c, m: Object.fromEntries(Object.keys(r.m).map((k) => [k, 2])) }];
  const ls = [calc0(s), calc(coefSum(g)), calc(out)];
  const far = b && b.c.n > 0 && r.c.n > 1 && isI(r.c) ? sqText(g, r, sq) : [];
  return why(
    titleOr(`なぜ、$${s}$ は $${out}$ になるの？`, `なぜ、$${l}$ の項は1つにまとめられるの？`),
    rule,
    [...(pair ? [{ play: pair, note }] : []), ...(pair && two ? [] : [{ lines: ls, note: `$${l}$ は、そのまま残る` }]), ...(pair || far.length ? [] : cmp(g, out)), ...far],
    b && qeq(qabs(b.c), Q1) && r.c.n !== 0
      ? `${b.c.n < 0 ? `$-${l}$ は、$${l}$ を**1個分ひく**こと` : `$+${l}$ は、$${l}$ が**1個分**あること`}。係数の $1$ は、書いていないだけ。`
      : `$${l}×${l}$ は $${l}^2$、$${l}+${l}$ は $2${l}$。\n$${out}$ を $${termMx({ ...r, c: r.c.n === 0 ? Q(2) : r.c })}^2$ としないように。`,
  );
}
function sqText(g: readonly Term[], r: Term, sq: Poly): WhyBlock[] {
  const t = compareText({ mx: plainMx(g), p: polyT(g) }, termMx(r), { mx: `${termMx(r)}^2`, p: sq });
  return t ? [{ text: t }] : [];
}
/** 種類のちがう項は、まとめられないわけ */
export function whyStop(x: Term, n: Term): Why {
  const l = monoMx(x.m),
    ln = monoMx(n.m),
    a = termMx(x),
    b = termMx({ ...n, c: qabs(n.c) }),
    sum = plainMx([x, n]);
  const bad: Term = { ...x, c: qadd(x.c, n.c), over: false };
  const len = !ln && isI(x.c) && isI(n.c) ? unlikeBars(x.c.n, n.c.n, l) : null;
  const t = bad.c.n !== 0 ? compareText({ mx: sum, p: polyT([x, n]) }, sum, { mx: termMx(bad), p: polyT([bad]) }) : null;
  return why(
    titleOr(`なぜ、$${a}$ と $${b}$ はまとめられないの？`, 'なぜ、これ以上まとめられないの？'),
    ln ? `$${a}$ は $${l}$ が、$${b}$ は $${ln}$ が、いくつ分かを表す。**数えているものがちがう**ので、1つにはできない。` : `$${a}$ は、$${l}$ がいくつ分かを表す。$${b}$ は、ただの数。**種類がちがう**ので、1つにはできない。`,
    [
      len ? { play: len, note: `$${l}$ の長さを変えると、$${sum}$ と $${termMx(bad)}$ のずれも変わる。同じ式なら、いつもぴったり合うはず` } : { play: kindBars(l, ln), note: ln ? `$${l}$ と $${ln}$ は、べつべつの数を表している` : `$${l}$ が $1$ の何個分かは、決まっていない` },
      ...(t ? [{ text: t.replace(/、\$[^$]*\$ も \$[^$]*\$ で同じ。/, '。') }] : []),
    ],
    `$${sum}$ のように、記号が残ったままの式が答えになることもある。`,
  );
}

/* ---- かっこ ---- */

export function whyPlus(from?: { mx: string; p: Poly }, to?: string): Why {
  const t = from && to ? compareText(from, to) : null;
  return why(
    'なぜ、＋( ) は、そのままはずせるの？',
    'たし算は、**どこから先に**計算しても、答えが同じ。だから、かっこが無くても変わらない。',
    [
      { lines: [calc0('10+(5-2)'), calc('10+3'), calc('13')], note: 'かっこの中を先に計算した' },
      { lines: [calc0('10+5-2'), calc('15-2'), calc('13')], note: 'かっこをはずして、前から計算した。同じ答え！' },
      ...(t ? [{ text: t }] : []),
    ],
    '式のはじめにあるかっこ（前に何も無い）も、$+$ のかっこと同じ。',
  );
}
/** −(x−5) が −x＋5 になるわけ */
export function whyMinus(ts: readonly Term[]): Why {
  /* かっこの中に、まだ計算していない部分があるとき */
  if (!ts.length)
    return why(
      'なぜ、中の符号が全部変わるの？',
      'かっこの前の $-$ は「$-1$ をかける」こと。中の**すべての項**にかかるので、符号が全部変わる。',
      [{ lines: [calc0('10-(5-2)'), calc('10-5+2'), calc('7')], note: 'かっこの中を先に計算しても、$10-3=7$ で同じ' }],
      'うしろの項の符号を変え忘れるまちがいが、いちばん多い。',
    );
  const out = scale(ts, Q(-1)),
    s = `-(${plainMx(ts)})`,
    [a, b] = ts;
  const two = ts.length === 2 && a.c.n > 0;
  const A = termMx(a),
    B = b ? termMx({ ...b, c: qabs(b.c) }) : '';
  const rule = two
    ? b.c.n < 0
      ? `ひきたいのは $${plainMx(ts)}$。$${A}$ をまるごとひくと、$${B}$ だけ**ひきすぎ**。だから、$${B}$ を**もどす**。`
      : `ひきたいのは $${plainMx(ts)}$ の全部。$${A}$ も $${B}$ も、**両方とも**ひく。`
    : 'かっこの前の $-$ は「$-1$ をかける」こと。中の**すべての項**にかかるので、符号が全部変わる。';
  const bad = out.map((t, i) => (i ? ts[i] : t));
  return why(
    titleOr(`なぜ、$${s}$ は $${plainMx(out)}$ になるの？`, 'なぜ、中の符号が全部変わるの？'),
    rule,
    [
      ...(two ? [{ play: minusBars(A, B, b.c.n > 0), note: b.c.n < 0 ? '「ひきすぎたら、もどす」。だから、うしろの符号は $+$ になる' : 'かっこの中のものは、1つ残らずひく' }] : []),
      ...(two ? [] : [{ lines: [calc0(s), calc(ts.map((t, i) => `${i ? '+' : ''}#e{(-1)}×${parT(t)}`).join('')), calc(plainMx(out))] }]),
      ...(ts.length > 1 ? cmp({ mx: s, p: polyT(out) }, out, bad) : []),
    ],
    'うしろの項の符号を変え忘れるまちがいが、いちばん多い。',
  );
}
/** 5x−(−3x) が 5x＋3x になるわけ */
export function whyDouble(t: Term, neg: boolean): Why {
  const v = termMx(t),
    o = termMx({ ...t, c: qneg(t.c) }, false);
  if (!neg) return whyPlus();
  return why(
    titleOr(`なぜ、$-(${v})$ は $${o}$ になるの？`, 'なぜ、符号が変わるの？'),
    'ひき算は、**ひく数の符号を変えて、たす**のと同じ。文字の項でも変わらない。',
    [
      { lines: [calc0(`-(${v})`), calc(`+(${o})`), calc(o)], note: '正負の数のひき算と、同じ考え方' },
      { text: '負の数のうらは正、正の数のうらは負。前の $-$ は「うら返す」合図、と考えてもよい。' },
    ],
  );
}
/** 分配法則 */
export function whyDist(k: Rat, ts: readonly Term[], o: { post?: boolean; dec?: boolean } = {}): Why {
  const out = scale(ts, k),
    kk = nMx(k, !!o.dec),
    K = parK(k, !!o.dec),
    ka = nMx(qabs(k), !!o.dec);
  const src = o.post ? `(${plainMx(ts)})×${K}` : `${kk}(${plainMx(ts)})`;
  const [a, b] = ts,
    two = ts.length === 2 && a.c.n > 0 && isI(k) && isI(a.c) && isI(b.c);
  const abs = (t: Term, s: Rat = Q1): string => termMx({ ...t, c: qabs(qmul(t.c, s)) });
  const bad = out.map((t, i) => (i ? { ...ts[i], c: k.n < 0 ? qneg(ts[i].c) : ts[i].c } : t));
  const list = ts.map((t) => `$${termMx(t)}$`).join(' にも ');
  const rule0 =
    isI(k) && k.n > 1
      ? `$${src}$ は「$${plainMx(ts)}$ が **${tsu(ka)}分**」。だから、${ts.map((t) => `$${termMx(t)}$`).join(' も ')} も、${tsu(ka)}分になる。`
      : k.n < 0
        ? `$${kk}$ は、かっこの中の ${list} にもかかる。負の数をかけるので、**符号も全部変わる**。`
        : `かっこの中の式**ぜんたい**を $${kk}$ 倍する。だから、${ts.map((t) => `$${termMx(t)}$`).join(' も ')} も、それぞれ $${kk}$ 倍になる。`;
  /* 項が多くて長くなるときは、項の名前を書かない */
  const rule = [...plain2(rule0)].length <= 92 ? rule0 : `かっこの中の式**ぜんたい**を $${kk}$ 倍する。だから、どの項も、それぞれ $${kk}$ 倍になる。`;
  const row = ts.map((t, i) => `${i ? '+' : ''}${o.post ? `${parT(t)}×#e{${K}}` : `#e{${K}}×${parT(t)}`}`).join('');
  const ls = [calc0(src), calc(row), calc(plainMx(out))];
  return why(
    titleOr(`なぜ、$${kk}$ を全部の項にかけるの？`, 'なぜ、全部の項にかけるの？'),
    rule,
    [
      ...(two ? [{ play: areaPlay({ k: ka, a: abs(a), b: abs(b), minus: b.c.n < 0, ka: abs(a, k), kb: abs(b, k) }), note: `たて $${ka}$ の長方形の**面積**で考える。${b.c.n < 0 ? '切り取る所も' : 'どちらの部分も'}、たては $${ka}$${k.n < 0 ? '。$-$ がつくと、さらに符号が全部変わる' : ''}` }] : []),
      ...(two && k.n > 0 ? [] : short(ls) ? [{ lines: ls }] : [{ lines: [calc0(src), calc(plainMx(out))] }]),
      ...(ts.length > 1 ? cmp({ mx: src, p: polyT(out) }, out, bad) : []),
    ],
    ts.length > 1 ? `$${plainMx(bad)}$ は、うしろの項に**かけ忘れた**まちがい。` : undefined,
  );
}
/** 全部の項をわるわけ */
export function whyShare(k: Rat, ts: readonly Term[], o: { bar?: boolean } = {}): Why {
  const out = ts.map((t) => ({ ...t, c: qdiv(t.c, k), over: false })),
    K = parK(k),
    s = plainMx(ts);
  const src = o.bar ? `[${s}/${nMx(k)}]` : `(${s})÷${K}`;
  const bad = out.map((t, i) => (i ? ts[i] : t));
  const bad2 = out.map((t, i) => (i ? t : ts[i]));
  const [a, b] = ts;
  const n = Math.abs(k.n);
  const fig = ts.length === 2 && isI(k) && k.n > 0 && isI(a.c) && isI(b.c) && !monoDeg(b.m) && monoDeg(a.m) ? shareScenes(k.n, a.c.n, b.c.n, monoMx(a.m)) : null;
  return why(
    titleOr(`なぜ、全部の項を $${nMx(k)}$ でわるの？`, 'なぜ、全部の項をわるの？'),
    `$${s}$ を **${tsu(n)}に等しく分ける**と考える。${ts.map((t) => `$${termMx({ ...t, c: qabs(t.c) })}$`).join(' も ')} も、それぞれ${tsu(n)}に分けることになる。`,
    [
      ...(fig ? [{ play: fig, note: `${n}人で同じずつ分けると、1人分は $${plainMx(out)}$` }] : [{ lines: [calc0(src), calc(ts.map((t, i) => `${i && t.c.n > 0 ? '+' : ''}${t.c.n < 0 ? '-' : ''}[${termMx({ ...t, c: qabs(t.c) })}/${nMx(k)}]`).join('')), calc(plainMx(out))] }]),
      ...cmp({ mx: src, p: polyT(out) }, out, polyT(bad).length ? bad : bad2),
    ],
    `$${plainMx(bad)}$ は、うしろの項を**わり忘れた**まちがい。`,
  );
}
/** 分数でわると、逆数をかけるわけ */
export function whyInv(r: Rat, src: string, out: string): Why {
  const a = qabs(r),
    inv = qdiv(Q1, a);
  const fig = a.d > 1 ? recipBars(a.n, a.d) : null;
  return why(
    a.d > 1 ? 'なぜ、分数でわると、逆数をかけるの？' : `なぜ、÷${plain(nMx(a))} は ×${plain(nMx(inv))} と同じなの？`,
    a.d > 1 ? `$1$ の中に $${nMx(a)}$ は $${nMx(inv)}$ 個分ある。だから「$÷${nMx(a)}$」は「$×${nMx(inv)}$」と同じ。` : `${tsu(a.n)}に分けた1つ分は、もとの $${nMx(inv)}$ 倍。だから、同じ意味になる。`,
    [...(fig ? [{ play: fig, note: '分母と分子を入れかえた数を、**逆数**という' }] : []), { lines: [calc0(src), calc(out)], note: '変わるのは、わる数と記号だけ' }],
    'ひっくり返すのは、**わる数だけ**。わられるほうの式は、そのまま。',
  );
}

/* ---- 1つの項の、かけ算・わり算 ---- */

export function whyMul(b: Term, k: Rat, after: boolean): Why {
  const c = nMx(b.c),
    l = monoMx(b.m),
    K = parK(k),
    r: Term = { ...b, c: qmul(b.c, k) };
  const src = after ? `${termMx(b)}×${K}` : `${nMx(k)}×${parT(b)}`;
  return why(
    'なぜ、数どうしを先にかけていいの？',
    'かけ算は、**順番を変えても**答えが同じ。だから、数は数どうしでまとめて計算できる。',
    [
      { lines: after ? [calc0(src), calc(`${c}×${l}×${K}`), calc(`${c}×${K}×${l}`), calc(termMx(r))] : [calc0(src), calc(`${nMx(k)}×${b.c.n < 0 ? `(${c})` : c}×${l}`), calc(termMx(r))], note: b.over ? `$${termMx(b)}$ は、$${l}$ の $${c}$ 倍。つまり $${c}×${l}$` : `$${termMx(b)}$ は、$${c}×${l}$ の $×$ をはぶいた書き方` },
      ...cmp({ mx: src, p: polyT([r]) }, [r], k.n !== 0 && b.c.n !== 0 ? [b, { k: 't', id: '', c: k, m: {} }] : undefined),
    ],
    '$×$ は、かけ算の記号。たし算・ひき算とまちがえないように。',
  );
}
/** 3つ以上のかけ算：2×3x×4 */
export const whyMulAll = (src: string, mid: string, out: string): Why =>
  why('なぜ、数どうしを先にかけていいの？', 'かけ算は、**順番を変えても**答えが同じ。だから、数を集めて先に計算し、文字は最後につける。', [{ lines: [calc0(src), calc(mid), calc(out)] }], '$×$ は、かけ算の記号。たし算・ひき算とまちがえないように。');
export function whyDiv(b: Term, k: Rat): Why {
  const r: Term = { ...b, c: qdiv(b.c, k), over: qdiv(b.c, k).d !== 1 };
  const l = monoMx(b.m),
    g = qdiv(b.c, k);
  const bars = isI(b.c) && isI(k) && isI(g) && b.c.n > 0 && k.n > 0 && l ? shareLike(b.c.n, k.n, l) : null;
  return why(
    'なぜ、わり算を分数の形にするの？',
    '分数の線は「$÷$」と**同じ意味**。分数の形にすると、約分が使えて、計算しやすい。',
    [
      ...(bars ? [{ text: bars }] : []),
      { lines: [calc0(`${termMx(b)}÷${parK(k)}`), calc(`${g.n < 0 ? '-' : ''}[${termMx({ ...b, c: qabs(b.c) })}/${nMx(qabs(k))}]`), calc(termMx(r))], note: g.n < 0 ? '符号がちがうわり算の答えは、負になる' : l ? `$${l}$ は、そのまま残る` : '分母と分子を、同じ数でわって簡単にする' },
      ...cmp({ mx: `${termMx(b)}÷${parK(k)}`, p: polyT([r]) }, [r]),
    ],
    l ? `わるのは、係数だけ。$${l}$ は消えないよ。` : undefined,
  );
}
const shareLike = (a: number, k: number, l: string): string => `「$${l}$ が${a}個分」を${tsu(k)}に分けると、1つ分は「$${l}$ が${a / k}個分」。`;
/** 式の中の、数だけのかけ算・わり算（2×3＋4x の 2×3） */
export function whyFirst(src: string, r: Term): Why {
  return why(
    'なぜ、かけ算・わり算を先に計算するの？',
    `$${src}$ は、**ひとかたまり**の数。かたまりの大きさを先に決めてから、ほかの項とまとめる。`,
    [
      { lines: [calc0(src), calc(termMx(r))], note: '数だけなので、ふつうの正負の数の計算' },
      { text: 'たとえば「$2$ 円のあめ1こと、$3$ 円のあめ4こ」の代金は $2+3×4$ 円。$3×4$ を先に計算して $14$ 円。前から順に計算すると $20$ 円になって、合わない。' },
    ],
    '$+$ や $-$ がまざっているときは、前から順に計算しないこと。',
  );
}
/** x×3 を 3x と書くわけ */
export function whyShort(src: string, r: Term): Why {
  return why(
    'なぜ、数を文字の前に書くの？',
    '文字式では、**× をはぶいて、数を文字の前に**書くと決めておくと、だれが書いても同じ形になる。',
    [{ lines: [calc0(src), calc(termMx(r))], note: 'かけ算は順番を変えてもよいので、数を前に出せる' }],
  );
}

/* ---- 書き方 ---- */

export function whyTidy(items: readonly { from: string; to: string; why: string }[]): Why {
  return why(
    'なぜ、書きなおすの？',
    '同じ式でも、書き方がちがうと、**まとめられる項**を見落としやすい。先に、いつもの形になおしておく。',
    items.slice(0, 3).map((x) => ({ lines: [calc0(x.from), calc(x.to)], note: x.why })),
  );
}
export function whyDec(list: readonly { from: string; to: string }[]): Why {
  return why(
    'なぜ、小数を分数になおすの？',
    '小数と分数がまざっていると、そのままでは計算できない。**分数にそろえる**と、通分して計算できる。',
    [{ lines: [...list.slice(0, 3).map((x) => ctr(`${x.from}=${x.to}`))], note: '$0.1$ は $[1/10]$、$0.5$ は $[5/10]=[1/2]$' }],
  );
}
/** 内側のかっこから、はずすわけ */
export function whyInner(outer: string, inner: string): Why {
  return why(
    'なぜ、内側のかっこから、はずすの？',
    '外側から見ると、内側のかっこは「まだ計算していない部分」。**内側を先に**すませると、外側の計算が1回ですむ。',
    [{ lines: [ctr(outer), ctr(`#d{${inner}}`)], note: 'まず、むらさきの部分だけを見る' }],
    '外側と内側を、いっぺんにはずそうとすると、符号をまちがえやすい。',
  );
}
/** 係数：−x、x/3 */
export function whyCoefOne(t: Term): Why {
  const l = monoMx(t.m),
    a = qabs(t.c),
    frac = a.d !== 1;
  const v = termMx(t);
  const body = `${t.c.n < 0 ? '(' : ''}${nMx(t.c, !!t.dec)}${t.c.n < 0 ? ')' : ''}×${l}`;
  const fig = frac && a.n < a.d ? partBar(a.n, a.d, l) : null;
  const one = qeq(a, Q1);
  return why(
    titleOr(`なぜ、$${v}$ の係数は $${nMx(t.c, !!t.dec)}$ なの？`, 'なぜ、それが係数なの？'),
    frac ? `$${v}$ は $${termMx({ ...t, c: Q(t.c.n), over: false })}÷${a.d}$、つまり $${l}$ の $${nMx(t.c)}$ 倍。文字に**かけてある数**が、係数。` : `文字に**かけてある数**を、係数という。$${v}$ を、$×$ を使った形にもどして考える。`,
    [...(fig ? [{ play: fig }] : []), { lines: [calc0(v), calc(`#e{${body.replace(`×${l}`, '')}}×${l}`)], note: one ? `$1$ は、書くのをはぶいてあるだけ` : '符号も、係数にふくめる' }],
    one ? (t.c.n < 0 ? `$${v}$ の係数を「$-$」や「$1$」としないこと。$-1$ だよ。` : `$${v}$ の係数を「$0$」や「なし」としないこと。$1$ だよ。`) : frac ? `$${v}$ の係数を $${a.d}$ としないこと。$${a.d}$ は、わっている数だよ。` : t.c.n < 0 ? '$-$ を落として、$' + nMx(a) + '$ と答えないように。' : undefined,
  );
}
/** 項の分け方 */
export function whyTerms(ts: readonly Term[]): Why {
  const add = ts.map((t, i) => (i ? '+' : '') + (i ? parT(t) : termMx(t))).join('');
  if (add === plainMx(ts))
    return why(
      'なぜ、符号の前で切るの？',
      '項は、**たし算でつながれた**1つ1つのこと。$+$ の所で切れば、項が1つずつ取り出せる。',
      [{ lines: [ctr(ts.map((t, i) => (i ? '#e{+}' : '') + `@w${i}{${termMx(t)}}`).join(''))], note: ts[0].c.n < 0 ? `はじめの $${termMx(ts[0])}$ の $-$ は、この項の符号。切りはなさない` : '$+$ は、項と項をつなぐ記号' }],
      '$-$ を切りはなして、数だけを項としないこと。符号も、項の一部。',
    );
  return why(
    'なぜ、符号の前で切るの？',
    'ひき算は、**負の数をたす**のと同じ。たし算だけの式になおすと、$+$ でつながれた1つ1つが項になる。',
    [{ lines: [calc0(plainMx(ts)), calc(add)], note: '$+$ の所で切ると、項が見える' }],
    '$-$ を切りはなして、数だけを項としないこと。符号も、項の一部。',
  );
}
/** 一次式かどうか */
/** t は文字が1つだけの項、long はそれを × を使って書いた形（2x と 2×x） */
export function whyLinear(t: Term, long: string): Why {
  const l = Object.keys(t.m)[0],
    v = termMx(t);
  return why(
    'なぜ、一次式というの？',
    `$${v}$ のように、文字が**1つだけ**かけてある項を、一次の項という。一次の項だけ、または一次の項と数でできた式が、一次式。`,
    [
      { play: lengthArea(l, l), note: `$${l}$ は長さ、$${l}^2$ は面積。かけてある文字の数がちがう` },
      { lines: [ctr(`${v}=${long}`), ctr(`${l}^2=#e{${l}×${l}}`)], note: `上は $${l}$ が1つ（一次）、下は $${l}$ が2つ（二次）` },
      { text: '数だけの項は、文字が無いので、あってもなくてもよい。' },
    ],
    `$[6/${l}]$ は、文字で**わっている**ので、一次の項ではない。`,
  );
}
/** 代入するときに（ ）をつけるわけ */
export function whySub(name: string, val: string, wrongMx: string, rightMx: string): Why {
  return why(
    'なぜ、（ ）をつけて入れるの？',
    `$${name}$ は、$${val}$ の**ひとまとまり**。まるごとたしたり、ひいたり、かけたりするので、（ ）でつつんでおく。`,
    [
      { lines: [ctr(rightMx)], note: '（ ）があるので、全部の項に計算がかかる' },
      { lines: [ctr(wrongMx)], note: '（ ）が無いと、はじめの項にしか、かからない（まちがい）' },
    ],
    'とくに、前が $-$ のときと、前に数があるときは、（ ）を忘れないこと。',
  );
}
/** 筆算：下の段の符号を変えるわけ */
export function whyColumn(b: readonly Term[]): Why {
  const neg = scale(b, Q(-1));
  return why(
    'なぜ、下の段の符号を変えるの？',
    `$${plainMx(b)}$ をひくことは、符号を全部変えた $${plainMx(neg)}$ を**たす**ことと同じ。`,
    [{ lines: [calc0(`-(${plainMx(b)})`), calc(`+(${plainMx(neg)})`)], note: 'たし算にしておくと、たての計算でまちがえにくい' }],
    '1つ目の項だけでなく、下の段の**全部の項**の符号を変える。',
  );
}
export { coefMx, qnum, isI, scale };
