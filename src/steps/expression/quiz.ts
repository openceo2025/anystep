/* やってみるの問い。画面には依存しない。
 *
 * まちがいの選択肢は、中学生がほんとうにするまちがいから作る（うしろの項へのかけ忘れ、符号の変え忘れ、x と数をまとめてしまう、など）。
 * 「次の行は？」だけでなく、「どの項とまとめられる？」「何をかければいい？」のように、考え方をたずねる問いもまぜる。 */
import { Q, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { gather, isNumT, plainMx, sameExpr, termMx, type Term } from '../../kit/algebra.ts';
import { choose } from '../../kit/build.ts';
import type { Quiz } from '../../kit/theme.ts';
import { nMx } from '../../math/num.ts';
import { monoKey, monoMx } from '../../math/poly.ts';
import { isI, parT, scale } from './whys.ts';

type Ng = readonly ([string, string] | null | undefined | false)[];
const pick = (q: string, ok: string, ng: Ng, good?: string): Quiz[] => choose(q, ok, ng, good, sameExpr);
const M = (s: string): string => `$${s}$`;
const z = (t: Term, c: Rat): Term => ({ ...t, c, over: false });
const drop0 = (ts: readonly Term[]): Term[] => ts.filter((t) => t.c.n !== 0);

/** 「3x とまとめられる項は、どれ？」 */
export function askLike(ts: readonly Term[]): Quiz[] {
  const x = ts.find((t) => !isNumT(t) && ts.some((u) => u !== t && monoKey(u.m) === monoKey(t.m)));
  if (!x) return [];
  const ok = ts.find((u) => u !== x && monoKey(u.m) === monoKey(x.m))!,
    l = monoMx(x.m);
  const ng = ts.filter((u) => monoKey(u.m) !== monoKey(x.m));
  return choose(
    `${M(termMx(x))} とまとめられる項は、どれ？`,
    M(termMx(ok)),
    ng.map((u) => [M(termMx(u)), isNumT(u) ? `$${termMx(u)}$ は、数だけの項。$${l}$ がついている項をさがそう` : `文字が $${monoMx(u.m)}$ だから、$${l}$ とは種類がちがうよ`]),
    `文字の部分が、同じ $${l}$ だね`,
  );
}
/** ならべかえたあとの式 */
export function askGather(ts: readonly Term[], g: readonly Term[]): Quiz[] {
  const moved = (t: Term, i: number): boolean => ts[i]?.id !== t.id;
  const neg = g.find((t, i) => t.c.n < 0 && i > 0 && moved(t, i)),
    pos = g.find((t, i) => t.c.n > 0 && i > 0 && moved(t, i));
  const flip = (u: Term): string => plainMx(g.map((t) => (t.id === u.id ? { ...t, c: qneg(t.c) } : t)));
  return pick('項をならべかえると、どれ？', M(plainMx(g)), [
    neg && [M(flip(neg)), `$${termMx(neg)}$ の $-$ も、いっしょに動かそう`],
    pos && [M(flip(pos)), `$${termMx(pos)}$ の符号は、動かしても変わらないよ`],
    neg && pos && [M(plainMx(g.map((t) => (t.id === neg.id || t.id === pos.id ? { ...t, c: qneg(t.c) } : t)))), '符号は、うしろの数や文字の持ちもの。いっしょに動かそう'],
  ]);
}
/** まとめたあとの式 */
export function askSum(g: readonly Term[], r: readonly Term[]): Quiz[] {
  const ks = [...new Set(g.map((t) => monoKey(t.m)))];
  const at = (k: string): Term[] => g.filter((t) => monoKey(t.m) === k);
  const swap = (k: string, c: Rat): Term[] => {
    const has = r.some((t) => monoKey(t.m) === k);
    const out = has ? r.map((t) => (monoKey(t.m) === k ? z(t, c) : t)) : [z(at(k)[0], c), ...r];
    return drop0(out);
  };
  const ng: ([string, string] | false)[] = [];
  const main = ks.find((k) => k && at(k).length > 1) ?? '';
  const l = main ? monoMx(at(main)[0].m) : '';
  const x = r.find((t) => monoKey(t.m) === main && main),
    n = r.find(isNumT);
  if (main) {
    const t = at(main);
    /* 5x−x を 5 にしてしまう */
    if (t.length === 2 && qeq(t[1].c, Q(-1)) && t[0].c.d === 1 && t[0].c.n > 1) ng.push([M(plainMx(drop0([...(n ? [{ ...n, c: qadd(n.c, t[0].c) }] : [z({ ...t[0], m: {} }, t[0].c)]), ...r.filter((u) => u !== x && u !== n)]))), `$${l}$ の文字が消えるのではないよ。$${l}$ が${t[0].c.n}個から、1個へるだけ`]);
    if (x && n && r.length === 2) {
      const c = qadd(x.c, n.c);
      if (c.n) ng.push([M(termMx(z(x, c))), `$${termMx(x)}$ と $${termMx(n)}$ は、種類がちがうので、まとめられないよ`]);
    }
    const c = t.slice(1).reduce((s, u) => qadd(s, qneg(u.c)), t[0].c);
    if (t.some((u) => u.c.n < 0) && c.n) ng.push([M(plainMx(swap(main, c))), `$${t.map((u, i) => termMx(u, i === 0)).join('')}$ を、符号もふくめて計算しよう`]);
    /* 2x＋3x を 5x² にしてしまう */
    if (x && t.every((u) => u.c.n > 0) && !x.over) ng.push([M(plainMx(r.map((u) => (u === x ? { ...u, m: { [Object.keys(u.m)[0]]: 2 } } : u)))), `$${l}$ をたしても、$${l}$ の2乗にはならないよ。$${l}$ の個数を数えよう`]);
    if (x && r.length === 1) ng.push([M(nMx(x.c, !!x.dec)), `数えたのは「$${l}$ が何個分か」。$${l}$ は、そのまま残るよ`]);
    /* 2x＋3x を 6x に（かけてしまう） */
    if (x && t.length === 2 && t.every((u) => u.c.n > 0)) ng.push([M(plainMx(swap(main, qmul(t[0].c, t[1].c)))), '係数は、かけるのではなく、たすよ']);
  }
  const nums = at('');
  if (nums.length > 1) {
    const c = nums.slice(1).reduce((s, u) => qadd(s, qneg(u.c)), nums[0].c);
    ng.push([M(plainMx(swap('', c))), `数の項 $${plainMx(nums)}$ を、符号もふくめて計算しよう`]);
  }
  if (x) ng.push([M(plainMx(swap(main, qneg(x.c)))), '符号を、もう一度たしかめよう']);
  if (x) ng.push([M(plainMx(swap(main, qadd(x.c, Q1)))), '係数の計算を、もう一度たしかめよう']);
  if (!main && ng.length < 2 && r.length) ng.push([M(plainMx(r.map((t, i) => (i ? t : z(t, qneg(t.c)))))), '符号を、もう一度たしかめよう']);
  return pick('まとめると、どれ？', M(plainMx(r)), ng.map((v) => (v && v[0] !== '$0$' ? v : v && r.length && plainMx(r) !== '0' ? v : v)));
}
/** これで終わりか（種類のちがう項どうし） */
export function askStop(r: readonly Term[]): Quiz[] {
  if (r.length < 2) return [];
  const [a, b] = r,
    s = plainMx(r);
  const c = qadd(a.c, b.c);
  return choose(`${M(s)} は、まだまとめられる？`, 'もう、まとめられない', [
    c.n !== 0 && [`$${termMx(z(a, c))}$ にまとめられる`, `$${termMx(a)}$ と $${termMx(b)}$ は、種類がちがうよ。ちがうものは、1つにできない`],
    [`$${nMx(c)}$ にまとめられる`, `文字を消してしまうことは、できないよ`],
  ], '種類のちがう項だけになったら、終わりだね');
}

/* ---- かっこ ---- */

/** ＋( )・−( ) をはずしたあと */
export function askUnits(before: string, parts: readonly { k: 1 | -1; ts: readonly Term[]; par: boolean }[]): Quiz[] {
  const all = (f: (p: { k: 1 | -1; ts: readonly Term[]; par: boolean }) => Term[]): string => plainMx(parts.flatMap(f));
  const open = (p: { k: 1 | -1; ts: readonly Term[] }): Term[] => (p.k < 0 ? p.ts.map((t) => ({ ...t, c: qneg(t.c) })) : [...p.ts]);
  const minus = parts.some((p) => p.par && p.k < 0);
  return pick(before.length > 22 ? 'かっこをはずすと、どれ？' : `$${before}$ のかっこをはずすと？`, M(all(open)), [
    minus && [M(all((p) => (p.par && p.k < 0 ? open(p).map((t, i) => (i ? p.ts[i] : t)) : open(p)))), 'うしろの項の符号も、変えるのを忘れずに'],
    minus && [M(all((p) => [...p.ts])), 'かっこの前は $-$。中の符号は、全部変わるよ'],
    minus && [M(all((p) => (p.par && p.k < 0 ? open(p).map((t, i) => (i ? t : p.ts[0])) : open(p)))), 'はじめの項の符号も、変えるのを忘れずに'],
    !minus && [M(all((p) => (p.par ? p.ts.map((t, i) => (i ? { ...t, c: qneg(t.c) } : t)) : [...p.ts]))), '前が $+$ のかっこは、中の符号を変えないよ'],
    !minus && [M(all((p) => (p.par ? p.ts.map((t) => ({ ...t, c: qneg(t.c) })) : [...p.ts]))), '符号が変わるのは、前が $-$ のときだけだよ'],
  ]);
}
/** k(a+b) を計算したあと */
export function askDist(src: string, k: Rat, ts: readonly Term[], kk: string): Quiz[] {
  const ok = scale(ts, k);
  const some = (f: (t: Term, i: number) => Term): string => plainMx(ok.map(f));
  return pick(`$${src}$ を計算すると、どれ？`, M(plainMx(ok)), [
    ts.length > 1 && [M(some((t, i) => (i ? z(t, k.n < 0 ? qneg(ts[i].c) : ts[i].c) : t))), `$${kk}$ は、うしろの項にもかけるよ`],
    k.n < 0 && ts.length > 1 && [M(some((t, i) => (i ? z(t, qneg(t.c)) : t))), 'うしろの項の符号を、たしかめよう。負の数をかけると、符号が変わるよ'],
    k.n < 0 && [M(some((t) => z(t, qneg(t.c)))), `かけるのは $${kk}$。符号も変わるよ`],
    k.n > 0 && ts.length > 1 && [M(some((t, i) => (i ? z(t, qneg(t.c)) : t))), '正の数をかけても、符号は変わらないよ'],
    /* 3x+0 のような、だれも書かない式は出さない */
    isI(k) && ts.every((t) => qadd(t.c, k).n !== 0) && [M(plainMx(ts.map((t) => z(t, qadd(t.c, k))))), 'たすのではなく、かけるよ'],
    ts.length > 1 && [M(some((t, i) => (i ? t : z(t, ts[0].c)))), 'はじめの項にも、かけるよ'],
  ]);
}
/** (a+b)÷k を計算したあと */
export function askShare(src: string, k: Rat, ts: readonly Term[]): Quiz[] {
  const ok = ts.map((t) => z(t, qdiv(t.c, k)));
  const some = (f: (t: Term, i: number) => Term): string => plainMx(ok.map(f));
  return pick(`$${src}$ を計算すると、どれ？`, M(plainMx(ok)), [
    ts.length > 1 && [M(some((t, i) => (i ? z(t, ts[i].c) : t))), `うしろの項も、$${nMx(k)}$ でわるよ`],
    ts.length > 1 && [M(some((t, i) => (i ? t : z(t, ts[0].c)))), `はじめの項も、$${nMx(k)}$ でわるよ`],
    k.n < 0 && [M(some((t) => z(t, qneg(t.c)))), '負の数でわると、符号が変わるよ'],
    ts.length > 1 && [M(some((t, i) => (i ? z(t, qneg(t.c)) : t))), 'うしろの項の符号を、たしかめよう'],
  ]);
}
/** ÷ 分数 を、× 逆数 になおす */
export function askInv(before: string, r: Rat): Quiz[] {
  const inv = qdiv(Q1, r),
    p = (v: Rat): string => (v.n < 0 ? `(${nMx(v)})` : nMx(v));
  return choose(`$÷${p(r)}$ は、何をかけるのと同じ？`, `$×${p(inv)}$`, [
    [`$×${p(r)}$`, 'わる数の、分母と分子を入れかえよう'],
    r.n < 0 && [`$×${p(qneg(inv))}$`, '逆数にしても、符号は変わらないよ'],
    [`$÷${p(inv)}$`, '逆数にしたら、$÷$ は $×$ に変えるよ'],
    r.n > 0 && [`$×${p(qneg(inv))}$`, '逆数は、分母と分子を入れかえるだけ。符号は変わらないよ'],
  ], before ? 'わる数だけを、ひっくり返すんだね' : undefined);
}
/** 1つの項の、かけ算・わり算 */
export function askTerm(src: string, r: Term, b: Term, k: Rat, div: boolean): Quiz[] {
  const l = monoMx(r.m);
  return pick(`$${src}$ を計算すると、どれ？`, M(termMx(r)), [
    r.c.n !== 0 && k.n < 0 !== false && [M(termMx({ ...r, c: qneg(r.c) })), '符号を、たしかめよう。負の数が1つなら負、2つなら正になるよ'],
    !div && isI(k) && [M(termMx(z(r, qadd(b.c, k)))), l ? '$×$ だから、係数は、たすのではなく、かけるよ' : '$×$ だから、たすのではなく、かけるよ'],
    !div && isI(k) && l !== '' && [M(plainMx([z(b, b.c), { k: 't', id: '', c: k, m: {} }])), '$×$ は、かけ算。たし算やひき算ではないよ'],
    div && isI(k) && [M(termMx(z(r, qadd(b.c, qneg(qabs(k)))))), '$÷$ だから、ひくのではなく、わるよ'],
    div && k.d !== 1 && [M(termMx({ ...r, c: qmul(b.c, k), over: qmul(b.c, k).d !== 1 })), 'わる数を、逆数にするのを忘れずに'],
    l !== '' && r.c.n !== 0 && [M(nMx(r.c)), `計算したのは係数だけ。$${l}$ は、そのまま残るよ`],
    r.c.n !== 0 && [M(termMx({ ...r, c: qneg(r.c) })), '符号を、もう一度たしかめよう'],
    [M(termMx({ ...r, c: qadd(r.c, Q1) })), '計算を、もう一度たしかめよう'],
  ]);
}
/** 項が1つだけのかっこ：5x−(−3x) */
export function askOne(src: string, ok: readonly Term[]): Quiz[] {
  return pick(`$${src}$ は、どう書ける？`, M(plainMx(ok)), [
    [M(plainMx(ok.map((t, i) => (i ? { ...t, c: qneg(t.c) } : t)))), '$-(-\\ )$ は $+$、$-(+\\ )$ は $-$ になるよ'.replace(/\\ /g, '○')],
    [M(plainMx(ok.map((t, i) => (i ? t : { ...t, c: qneg(t.c) })))), 'はじめの項の符号は、そのままだよ'],
  ]);
}
/** 書き方をなおす */
export function askTidy(from: string, to: Term): Quiz[] {
  const l = monoMx(to.m);
  return pick(`$${from}$ は、どう書く？`, M(termMx(to)), [
    l !== '' && [M(nMx(to.c, !!to.dec)), `文字の $${l}$ は、消えないよ`],
    to.c.n !== 0 && [M(termMx({ ...to, c: qneg(to.c) })), '符号は、変わらないよ'],
    to.c.n !== 0 && [M(termMx({ ...to, c: qadd(to.c, Q1) })), '係数を、もう一度たしかめよう'],
    to.c.n === 0 && ['$1$', '$0$ に何をかけても、$0$ になるよ'],
  ]);
}
export { gather, parT };
