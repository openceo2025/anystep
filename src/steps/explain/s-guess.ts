/* 予想は正しい？（no・nos・pr）。例で調べる → 反例をさがす → 正しい予想になおす（正しければ、文字で説明する）。 */
import { UserError } from '../../core/step.ts';
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { calc0, say, type Line } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import type { Pen, Scene } from '../../figure/scene.ts';
import { bits, constOf, mod, multi, mxOf, noConst, pol, Shiki, sumBits, type Job, type Part } from './core.ts';
import { OPN, OPS, OP_ITEMS, calcOp, exprOf, pairFlow, polyOf, type Op, type Qr } from './s-oe.ts';
import { bars, blocks } from './figs.ts';
import { CLS, CLS_OPT, kindOf, listMx, seqNg, whyNext, type ClsId } from './s-sum.ts';
import { tab, whyExample, whyTwo } from './whys.ts';

/** 例の表。ok が null の行は、まだ調べていない */
type Row = { c: string[]; ok: boolean | null };
const exTab = (head: string[], rows: Row[], alt: string): Scene =>
  tab([head, ...rows.map((r) => [...r.c.map((v) => (r.ok === null ? null : { v, bold: r.ok === false })), r.ok === null ? null : { v: r.ok ? '○' : '×', pen: (r.ok ? 'c' : 'e') as Pen, fill: (r.ok ? 'c' : 'e') as Pen, bold: true }])], alt, { rowH: 34 });

const whyCounter = (bad: string): Why =>
  why('なぜ、1つの例で「正しくない」といえるの？', '「いつでも」は、例外が1つもない、という意味。あてはまらない例（**反例**）が1つあれば、その予想は正しくない。', [
    { text: `見つけた反例：${bad}` },
    { text: '反対に、「正しい」と示すには、合う例をいくつならべても足りない。文字の式で説明しよう。' },
  ], '反例は、予想の**条件に合う数**の中からさがす。条件に合わない数は、反例にならない。');

/* ---- 2つの数の予想 ---- */

type CId = 'even' | 'odd' | 'm3' | 'm4' | 'm5';
const C: Record<CId, Qr & { t: string }> = { even: { q: 2, r: 0, t: '偶数' }, odd: { q: 2, r: 1, t: '奇数' }, m3: { q: 3, r: 0, t: '3の倍数' }, m4: { q: 4, r: 0, t: '4の倍数' }, m5: { q: 5, r: 0, t: '5の倍数' } };
type TId = 'even' | 'odd' | 'm3' | 'm4' | 'm5' | 'm6' | 'm8' | 'm9' | 'm10' | 'm12';
const T: Record<TId, Qr & { t: string }> = { even: C.even, odd: C.odd, ...Object.fromEntries([3, 4, 5, 6, 8, 9, 10, 12].map((q) => [`m${q}`, { q, r: 0, t: multi(q) }])) } as Record<TId, Qr & { t: string }>;
export const CIDS = Object.keys(C) as CId[],
  TIDS = Object.keys(T) as TId[];

export function truth(a: CId, b: CId, op: Op, t: TId): boolean {
  const p = polyOf(C[a], C[b], op);
  return noConst(p).every((x) => x.c.n % T[t].q === 0) && mod(constOf(p), T[t].q) === T[t].r;
}
/** 文字の計算に入ってからの図。K 個ずつの組にして、式といっしょに動かす（積は、pairFlow が長方形をかく） */
function pairFigs(A: Qr, B: Qr, op: Op, K: number): { fig?: Scene; figEnd?: Scene; figK?: Scene } {
  if (op === 'mul' || K < 2 || K > 9 || A.q % K || B.q % K || A.r >= K || B.r >= K) return {};
  const ca = mxOf(pol({ m: A.q / K })),
    cb = mxOf(pol({ n: B.q / K }));
  const ns = (t: boolean) => [
    { id: 'a' as const, cols: ca, r: A.r, ...(t ? { t: exprOf(A, 'm') } : {}) },
    { id: 'b' as const, cols: cb, r: B.r, ...(t ? { t: exprOf(B, 'n') } : {}) },
  ];
  const fig = blocks(K, ns(true), 'two', `2つの数を、${K} 個ずつの組で表した図`);
  const g = (sg: number, c: number): string => mxOf(pol({ m: A.q / K, n: (sg * B.q) / K, '': c }));
  if (op === 'sub') return { fig, figEnd: blocks(K, ns(false), 'dif', 'ひいた残りの、組と余りの図', { left: g(-1, A.r < B.r ? -1 : 0) }) };
  const figK = blocks(K, ns(false), 'sum', '全部の組を、1つのまとまりとして見た図', { join: g(1, A.r + B.r >= K ? 1 : 0) });
  /* 組の数が 2n などのときは、とちゅうの字（22n）が読めないので、まとめた図だけを使う */
  return { fig, figEnd: ca === 'm' && cb === 'n' ? blocks(K, ns(false), 'sum', '2つの数を合わせて、組と余りをまとめた図') : figK, figK };
}
function noJob(ia: CId, ib: CId, op: Op, it: TId): Job {
  const A = C[ia],
    B = C[ib],
    X = T[it];
  const on = OPN[op];
  const who = `${A.t}と${B.t}`;
  const claim = `${who}の${on}は、いつでも${X.t}になる`;
  const inA = (v: number, c: Qr): boolean => mod(v, c.q) === c.r;
  /* 条件に合う、小さい組。同じ数どうしは、あとまわし */
  const cand: [number, number][] = [];
  for (let x = 1; x <= 24; x++) for (let y = 1; y <= 24; y++) if (inA(x, A) && inA(y, B) && (op !== 'sub' || x > y)) cand.push([x, y]);
  cand.sort((p, q) => (p[0] === p[1] ? 100 : 0) + p[0] + p[1] - ((q[0] === q[1] ? 100 : 0) + q[0] + q[1]) || p[0] - q[0]);
  const val = (p: [number, number]): number => calcOp(p[0], p[1], op);
  const fit = (p: [number, number]): boolean => inA(val(p), X);
  const uniq = (l: [number, number][]): [number, number][] => l.filter((p, i) => l.findIndex((q) => val(q) === val(p)) === i);
  const goods = uniq(cand.filter(fit)),
    bads = uniq(cand.filter((p) => !fit(p)));
  const ok = truth(ia, ib, op, it);
  const show = (p: [number, number]): string => `${p[0]}${OPS[op]}${p[1]}=${val(p)}`;
  const gs = goods.slice(0, ok ? 3 : 2),
    bad = bads[0];
  const head = ['1つめ', '2つめ', on, `"${X.t}？"`];
  const rowOf = (p: [number, number], k: boolean | null): Row => ({ c: [`${p[0]}`, `${p[1]}`, `${val(p)}`], ok: k });
  /* はじめから合わないときは、合わない例を2つならべる */
  const none = !gs.length;
  const seen = ok ? gs : none ? bads.slice(0, 2) : [...gs, bad];
  const fig = (n: number): Scene => exTab(head, seen.map((p, i) => rowOf(p, i < n ? fit(p) : null)), `${who}の${on}が、${X.t}かどうかを調べる表`);
  const out: [number, number] = [A.r ? 4 : 3, bad ? bad[1] : gs[0][1]];
  return {
    text: `予想：${who}の${on}は${X.t}`,
    ask: { text: `次の予想は、正しいか。\n「**${claim}**」\n正しければ、文字で説明しよう。正しくなければ、反例をあげて、正しい予想になおそう。` },
    start: '予想が、いつでも成り立つかを調べる',
    solve() {
      const b = steps(),
        S = new Shiki(b);
      b.start(say(`予想：${claim}。`), { label: '予想を読む', goal: '条件と、結論に分けて読む', desc: `条件は「${who}」、結論は「${on}が${X.t}」`, fig: fig(0) });
      const p0 = seen[0];
      if (!none) b.add(gs.map((p) => calc0(show(p))), {
        label: '例で調べる', goal: '条件に合う数を入れて、調べる',
        desc: `$${gs.map(val).join('$、$')}$ は${X.t}。ここまでは、予想に合っている${ok ? '' : `。でも、例はまだ${gs.length}つだけ`}`,
        quiz: choose(`この予想の条件に合う、2つの数は？`, `$${p0[0]}$ と $${p0[1]}$`, [[`$${out[0]}$ と $${p0[1]}$`, `$${out[0]}$ は${A.t}かな？ 条件を読みなおそう`], [`$${p0[0]}$ と $${B.r ? p0[1] + 1 : p0[1] + 1}$`, `$${p0[1] + 1}$ は${B.t}かな？ 条件を読みなおそう`]]),
        fig: fig(gs.length), why: whyExample(), fresh: true,
      });
      const kd = kindOf(polyOf(A, B, op));
      const F = pairFigs(A, B, op, ok ? X.q : kd.k);
      const letters = (): void => {
        const ea = exprOf(A, 'm'),
          eb = exprOf(B, 'n');
        S.letters([`$m$、$n$ を整数とすると、${A.t === B.t ? `2つの${A.t}` : who}は、`, `$${ea}$、$${eb}$ と表せる。`], {
          goal: ok ? '合う例だけでは足りない。文字で説明する' : '正しい予想を、文字の式で見つける', desc: '関係のない2つの数だから、別の文字を使う',
          quiz: choose(`${A.t === B.t ? `2つの${A.t}` : who}を、文字で表すと？`, `$${ea}$、$${eb}$`, [[`$${exprOf(A, 'n')}$、$${eb}$`, A.t === B.t ? '同じ文字だと、2つがいつも同じ数になってしまうよ' : '同じ文字だと、2つの数に、かってな関係がついてしまうよ'], [`$m+${A.q}$、$n+${B.q}$`, `$m=${A.q === 2 ? 1 + A.r : 1}$ を入れて、${A.t}になるか見てみよう`]]),
          why: whyTwo((n) => A.q * n + A.r, (n) => B.q * n + B.r, ea, eb, A.t === B.t ? '同じ数どうし' : 'かってな関係のついた数', 2, 5),
          fig: F.fig,
        });
      };
      if (ok) {
        letters();
        const r = pairFlow(S, A, B, op, { ...F, k: X.q, head: `この2つの数の${on}は、`, goal: `2つの数の${on}を、文字の式で表す` });
        S.conclude({ inner: r.inner, k: X.q, rest: r.rest, is: X.t, what: `${who}の${on}`, ends: `いつでも${X.t}になる`, full: r.full });
        b.add([S.A[S.A.length - 1], say('予想は**正しい**。')], { label: '予想を判断する', goal: '予想が正しいかを、答える', desc: '文字で示せたから、「いつでも」といえる', quiz: choose('予想が正しいといえる理由は？', '文字の式で、いつでも成り立つと示せたから', [['3つの例で、成り立ったから', '例だけでは、ほかの数のことは分からないよ'], ['反例が、まだ見つからないから', '見つからないだけでは、「無い」とはいえないよ']]), fresh: true });
        const t: [number, number] = op === 'sub' ? [A.q * 9 + A.r, B.q * 2 + B.r] : [A.q * 5 + A.r, B.q * 4 + B.r];
        const more = kd.k > X.q && !kd.rest ? `\n実は、もっとくわしく「${kd.k}の倍数」ともいえる。` : '';
        return b.done({ answer: '予想は、正しい', check: `ほかの数でも試そう。$${show(t)}$ で、${X.r ? `$${val(t)}=2×${(val(t) - 1) / 2}+1$` : `$${val(t)}=${X.q}×${val(t) / X.q}$`}。たしかに${X.t}。${more}`, doneGoal: '正しいと、説明できた！' });
      }
      b.add([...(none ? seen : [bad]).map((p) => calc0(show(p))), say(`$${(none ? seen : [bad]).map(val).join('$ も $')}$ ${none && seen[1] ? 'も' : 'は'}、${X.t}ではない。`)], {
        label: '反例を見つける', goal: '予想がくずれる例を、さがす', desc: none ? `条件に合う数なのに、${on}が${X.t}にならない。はじめの例から、もう合わない` : `$${bad[0]}$ と $${bad[1]}$ は条件に合うのに、${on}が${X.t}にならない。これが反例`,
        quiz: choose('この予想の反例は、どれ？', `$${show(bad)}$`, [...gs.slice(0, 2).map((p) => [`$${show(p)}$`, `$${val(p)}$ は${X.t}だから、予想に合っている例だよ`] as Ng), [`$${show(out)}$`, `$${out[0]}$ は${A.t}ではないよ。反例は、条件に合う数の中からさがそう`]]),
        fig: fig(seen.length), why: whyCounter(`$${show(bad)}$。$${val(bad)}$ は${X.t}ではない`), fresh: true,
      });
      b.add(say('だから、この予想は**正しくない**。'), { label: '予想を判断する', goal: '予想が正しいかを、答える', desc: `反例が1つあるから、「いつでも${X.t}」とはいえない`, fresh: true });
      if (kd.k === 1) return b.done({ answer: `正しくない（反例 $${show(bad)}$）`, check: `文字で表すと $${mxOf(polyOf(A, B, op))}$。くくれる数がないので、「いつでも□の倍数」という形には、なおせない。`, doneGoal: '反例が見つかった！' });
      letters();
      const r = pairFlow(S, A, B, op, { ...F, head: `この2つの数の${on}は、`, goal: `${on}が本当はどんな数になるか、計算する` });
      S.conclude({ inner: r.inner, k: r.k, rest: r.rest, is: r.is, what: `${who}の${on}`, ends: `いつでも${r.is}になる`, full: r.full, mid: '正しくは' });
      S.sheet({ what: `${who}の${on}`, ends: `いつでも${r.is}になる`, wrong: [[`${who}の${on}は、いつでも${X.t}になる`, '反例が見つかった、もとの予想だよ']] });
      return b.done({ answer: `正しくない（反例 $${show(bad)}$）。\n正しくは「いつでも${r.is}」`, check: `調べた例の${on}は $${seen.map(val).join('$、$')}$。どれも${r.is}になっている。`, doneGoal: '予想を、正しくなおせた！' });
    },
  };
}

/* ---- 連続する数の和の予想 ---- */

function nosJob(k: number, c: ClsId, Q: number): Job {
  const { q, r, name } = CLS[c];
  const who = `連続する${k}つの${name}`,
    what = `${who}の和`;
  const es = Array.from({ length: k }, (_, i) => mxOf(pol({ n: q, '': r + q * i })));
  const p = sumBits(bits(es));
  const kd = kindOf(p);
  const val = (n: number, i: number): number => q * n + r + q * i;
  const sum = (n: number): number => es.reduce((s, _, i) => s + val(n, i), 0);
  const ok = !kd.rest && kd.k % Q === 0;
  const from = Array.from({ length: 40 }, (_, i) => i + 1);
  const goods = from.filter((n) => sum(n) % Q === 0),
    bads = from.filter((n) => sum(n) % Q);
  const gs = goods.slice(0, ok ? 3 : 2),
    bad = bads[0];
  const show = (n: number): string => `${es.map((_, i) => val(n, i)).join('+')}=${sum(n)}`;
  const claim = `${what}は、いつでも${Q}の倍数になる`;
  /* 文字の計算に入ってからの図。棒のでこぼこを、ならすか、組にする */
  const fb = { k, step: q, off: r, base: q === 1 ? 'n' : `${q}n` };
  const flat = (q * (k - 1)) % 2 === 0;
  const lev = mxOf(pol({ n: q, '': r + (q * (k - 1)) / 2 })),
    pair = mxOf(sumBits(bits([es[0], es[k - 1]])));
  const figUp = bars({ ...fb, tops: es, stage: 'up', alt: `${who}を表す棒。青い部分は、同じ高さ` });
  const figEnd = flat ? bars({ ...fb, tops: es.map(() => lev), stage: 'level', alt: 'でこぼこをならして、同じ高さになった棒' }) : bars({ ...fb, tops: es.map(() => pair), stage: 'pair', alt: '小さい数と大きい数を組にして重ねた棒' });
  const none = !gs.length;
  const seen = ok ? gs : none ? bads.slice(0, 2) : [...gs, bad];
  const short = (n: number): string => (k <= 4 ? es.map((_, i) => val(n, i)).join(', ') : `${val(n, 0)}, ${val(n, 1)}, "…", ${val(n, k - 1)}`);
  const fig = (m: number): Scene => {
    const rows = [[`"${k}つの数"`, '和', `"${Q}の倍数？"`], ...seen.map((n, i) => (i < m ? [short(n), `${sum(n)}`, { v: sum(n) % Q ? '×' : '○', pen: (sum(n) % Q ? 'e' : 'c') as Pen, fill: (sum(n) % Q ? 'e' : 'c') as Pen, bold: true }] : [null, null, null]))];
    return tab(rows, `${what}が、${Q}の倍数かどうかを調べる表`, { rowH: 34, cols: [2, 1, 1.4] });
  };
  return {
    text: `予想：${what}は${Q}の倍数`,
    ask: { text: `次の予想は、正しいか。\n「**${claim}**」\n正しければ、文字で説明しよう。正しくなければ、反例をあげて、正しい予想になおそう。` },
    start: '予想が、いつでも成り立つかを調べる',
    solve() {
      const b = steps(),
        S = new Shiki(b);
      b.start(say(`予想：${claim}。`), { label: '予想を読む', goal: '条件と、結論に分けて読む', desc: `条件は「${who}」、結論は「和が${Q}の倍数」`, fig: fig(0) });
      const n0 = seen[0];
      if (!none) b.add(gs.map((n) => calc0(show(n))), {
        label: '例で調べる', goal: '条件に合う数を入れて、調べる',
        desc: `$${gs.map(sum).join('$、$')}$ は${Q}の倍数。ここまでは、予想に合っている${ok ? '' : `。でも、例はまだ${gs.length}つだけ`}`,
        quiz: choose(`この予想の条件に合うのは？`, `$${short(n0)}$`, [[`$${es.slice(0, Math.min(k, 4)).map((_, i) => val(n0, 0) + (q === 1 ? 2 : 1) * i).join(', ')}$${k > 4 ? ' と続く数' : ''}`, `連続する${name}は、$${q}$ ずつ大きくなるよ`], [`$${es.slice(0, Math.min(k, 4)).map((_, i) => val(n0, 0) * (i + 1)).join(', ')}$${k > 4 ? ' と続く数' : ''}`, 'となりどうしの差を、たしかめよう']]),
        fig: fig(gs.length), why: whyExample(), fresh: true,
      });
      if (!ok) {
        b.add([...(none ? seen : [bad]).map((n) => calc0(show(n))), say(`$${(none ? seen : [bad]).map(sum).join('$ も $')}$ ${none && seen[1] ? 'も' : 'は'}、${Q}の倍数ではない。だから、予想は**正しくない**。`)], {
          label: '反例を見つける', goal: '予想がくずれる例を、さがす', desc: none ? `条件に合う数なのに、和が${Q}の倍数にならない。はじめの例から、もう合わない` : `$${short(bad)}$ は条件に合うのに、和が${Q}の倍数にならない。これが反例`,
          quiz: choose('この予想の反例は、どれ？', `$${show(bad)}$`, [...gs.slice(0, 2).map((n) => [`$${show(n)}$`, `$${sum(n)}$ は${Q}の倍数だから、予想に合っている例だよ`] as Ng), [`$${es.map((_, i) => val(bad, 0) + 2 * q * i).join('+')}=${k * val(bad, 0) + q * k * (k - 1)}$`, `連続する${name}になっていないよ。条件に合う数の中からさがそう`]]),
          fig: fig(seen.length), why: whyCounter(`$${show(bad)}$`), fresh: true,
        });
      }
      const K = ok ? Q : kd.k;
      S.letters(['$n$ を整数とすると、', `${who}は、${listMx(es)} と表せる。`], { goal: ok ? '合う例だけでは足りない。文字で説明する' : '正しい予想を、文字の式で見つける', desc: `$${q}$ ずつたしていく`, quiz: choose(`${who}を、文字で表すと？`, listMx(es), seqNg(c, k)), fig: figUp, why: whyNext(c, false) });
      const bs = bits(es);
      S.setup(bs, { goal: '全部をたす式を書く', desc: '1つ1つの数を、かっこに入れてたす', head: `${k}つの数の和は、` });
      S.simplify(bs, { fig: figEnd, desc: flat ? `でこぼこをならすと、$${lev}$ が ${k} 本分になる` : k === 2 ? `2つを合わせると、$${pair}$` : `小さい数と大きい数を組にすると、$${pair}$ が ${k / 2} 組できる` });
      const plain = mxOf(p) === `${K}n+${kd.rest}`;
      const ins = plain ? 'n' : S.factor(p, K, { rest: kd.rest });
      const is = ok ? multi(Q) : kd.is;
      S.conclude({ inner: ins, k: K, rest: kd.rest, is, what, ends: `いつでも${is}になる`, ...(plain ? { full: mxOf(p) } : {}), mid: ok ? 'したがって' : '正しくは' });
      if (ok) {
        b.add([S.A[S.A.length - 1], say('予想は**正しい**。')], { label: '予想を判断する', goal: '予想が正しいかを、答える', desc: '文字で示せたから、「いつでも」といえる', quiz: choose('予想が正しいといえる理由は？', '文字の式で、いつでも成り立つと示せたから', [['3つの例で、成り立ったから', '例だけでは、ほかの数のことは分からないよ'], ['反例が、まだ見つからないから', '見つからないだけでは、「無い」とはいえないよ']]), fresh: true });
        return b.done({ answer: '予想は、正しい', check: `ほかの数でも試そう。$${show(20)}$ で、$${sum(20)}=${Q}×${sum(20) / Q}$。たしかに${Q}の倍数。`, doneGoal: '正しいと、説明できた！' });
      }
      S.sheet({ what, ends: `いつでも${is}になる`, wrong: [[`${what}は、いつでも${Q}の倍数になる`, '反例が見つかった、もとの予想だよ']] });
      return b.done({ answer: `正しくない（反例 $${k <= 4 ? show(bad) : `${val(bad, 0)}+${val(bad, 1)}+"…"+${val(bad, k - 1)}=${sum(bad)}`}$）。\n正しくは「いつでも${is}」`, check: `調べた例の和は $${seen.map(sum).join('$、$')}$。どれも${is}になっている。`, doneGoal: '予想を、正しくなおせた！' });
    },
  };
}

/* ---- いろいろな予想 ---- */

interface Pr {
  t: string;
  /** 表の見出しと、例（予想に合うもの2つ・反例） */
  head: string[];
  good: string[][];
  bad: string[];
  /** 反例を式で・言葉で */
  badMx: string;
  badT: string;
  goodMx: [string, string];
  /** 条件に合わない「反例」もどき */
  off: Ng;
  cause: { q: string; ok: string; ng: Ng[]; t: string; why: Why };
  fix: string;
  fixQ: Ng[];
  proof: Line[];
  /** 「正しいわけ」の説明（省くと、いつでもいえる理由の説明） */
  proofT?: string;
  check: string;
}
const PR = {
  pp: {
    t: '2つの素数の和は、いつでも偶数になる', head: ['素数', '素数', '和', '"偶数？"'], good: [['3', '5', '8'], ['7', '11', '18']], bad: ['2', '3', '5'], badMx: '2+3=5', badT: '$5$ は、偶数ではない。', goodMx: ['3+5=8', '7+11=18'],
    off: ['$4+9=13$', '4 も 9 も素数ではないよ。条件に合う数でさがそう'],
    cause: { q: '予想がくずれたのは、どの素数のせい？', ok: '$2$', ng: [['$3$', '$3+5=8$ のときは、偶数だったね'], ['$5$', '$3+5=8$ のときは、偶数だったね']], t: '素数の中で、2 だけが偶数。ほかの素数は、全部奇数', why: why('なぜ、2 だけがちがうの？', '2 より大きい偶数は、2 でわりきれるから素数ではない。だから、偶数の素数は 2 だけ。', [{ lines: [calc0('2, 3, 5, 7, 11, 13, 17, 19, "…"')], note: '素数を小さい順にならべた。偶数は、はじめの 2 だけ' }]) },
    fix: '2 をふくまない2つの素数の和は、いつでも偶数になる', fixQ: [['2つの素数の和は、いつでも奇数になる', '$3+5=8$ は、どうかな？'], ['2つの素数の積は、いつでも偶数になる', '$3×5=15$ は、どうかな？']],
    proof: [say('2 でない素数は奇数だから、$2m+1$、$2n+1$（$m$、$n$ は整数）と表せる。'), calc0('(2m+1)+(2n+1)=2(m+n+1)'), say('$m+n+1$ は整数だから、和は偶数になる。')], check: '$13+17=30$、$5+19=24$。2 をふくまなければ、たしかに偶数。',
  },
  po: {
    t: '素数は、いつでも奇数である', head: ['素数', '"奇数？"'], good: [['3'], ['7']], bad: ['2'], badMx: '2=2×1', badT: '$2$ は素数で、しかも偶数。', goodMx: ['3=2×1+1', '7=2×3+1'],
    off: ['$8=2×4$', '8 は素数ではないよ。条件に合う数でさがそう'],
    cause: { q: '2 が素数なのは、なぜ？', ok: '1 と 2 のほかに、約数がないから', ng: [['偶数だから', '偶数の 4 は、素数かな？'], ['いちばん小さい自然数だから', 'いちばん小さい自然数は 1 だね。1 は素数ではないよ']], t: '2 の約数は、1 と 2 だけ。だから 2 は素数', why: why('素数って、どんな数だった？', '1 とその数のほかに、約数がない自然数。1 は素数に入れない。', [{ lines: [calc0('2 " の約数："1, 2'), calc0('4 " の約数："1, 2, 4')], note: '2 は素数。4 は、2 でもわりきれるから、素数ではない' }]) },
    fix: '2 より大きい素数は、いつでも奇数である', fixQ: [['奇数は、いつでも素数である', '9 は、どうかな？'], ['素数は、いつでも偶数である', '3 は、どうかな？']],
    proof: [say('2 より大きい偶数は、$2×$（2 以上の整数）と表せる。'), say('2 でわりきれるので、素数ではない。'), say('だから、2 より大きい素数は、全部奇数である。')], check: '2 より大きい素数 $3, 5, 7, 11, 13, 17$ は、どれも奇数。',
  },
  op: {
    t: '1より大きい奇数は、いつでも素数である', head: ['奇数', '約数', '"素数？"'], good: [['5', '1, 5'], ['7', '1, 7']], bad: ['9', '1, 3, 9'], badMx: '9=3×3', badT: '$9$ は 3 でわりきれるから、素数ではない。', goodMx: ['5=1×5', '7=1×7'],
    off: ['$8=2×4$', '8 は奇数ではないよ。条件に合う数でさがそう'],
    cause: { q: '9 のほかにも、素数でない奇数は？', ok: '$15$', ng: [['$13$', '13 の約数を、さがしてみよう'], ['$11$', '11 の約数を、さがしてみよう']], t: '奇数どうしをかけた数は、奇数なのに素数ではない', why: why('なぜ、素数でない奇数があるの？', '3 以上の奇数どうしをかけると、答えは奇数。でも、かけた数でわりきれるから、素数ではない。', [{ lines: [calc0('3×3=9'), calc0('3×5=15'), calc0('5×5=25')], note: 'どれも奇数で、素数ではない' }]) },
    fix: '1より大きい奇数には、素数も、素数でない数もある', fixQ: [['1より大きい奇数は、どれも素数ではない', '3 は、どうかな？'], ['素数は、いつでも奇数である', '2 は、どうかな？']],
    proof: [say('3 は奇数で、素数である。'), say('9 は奇数で、素数ではない。'), say('だから、奇数というだけでは、素数かどうかは決まらない。')], proofT: '「どちらもある」と示すには、素数の例と、そうでない例を、1つずつあげればよい', check: '$3, 5, 7, 9, 11, 13, 15$ のうち、9 と 15 は素数ではない。',
  },
  big: {
    t: '2つの整数の和は、どちらの数よりも大きい', head: ['整数', '整数', '和', '"大きい？"'], good: [['3', '5', '8'], ['1', '9', '10']], bad: ['3', '-2', '1'], badMx: '3+(-2)=1', badT: '$1$ は、$3$ より小さい。', goodMx: ['3+5=8', '1+9=10'],
    off: ['$0.5+0.2=0.7$', '0.5 や 0.2 は、整数ではないよ'],
    cause: { q: '和が小さくなるのは、どんなとき？', ok: '負の数をたすとき', ng: [['大きい数をたすとき', '$3+5$ と $3+500$ をくらべてみよう'], ['奇数をたすとき', '$3+5$ は、どうだった？']], t: '負の数をたすと、数直線を左へ進むので、小さくなる', why: why('なぜ、負の数も調べるの？', '「整数」には、正の整数・0・負の整数がある。正の数だけで調べると、見おとしてしまう。', [{ lines: [calc0('3+(-2)=1'), calc0('3+0=3')], note: '0 をたしたときも、「どちらよりも大きい」とはいえない' }], '予想を調べるときは、0 と負の数も、かならず試そう。') },
    fix: '2つの**正の**整数の和は、どちらの数よりも大きい', fixQ: [['2つの負の整数の和は、どちらの数よりも大きい', '$(-3)+(-2)$ は、いくつ？'], ['2つの整数の和は、どちらの数よりも小さい', '$3+5$ は、どうかな？']],
    proof: [say('正の数 $b$ をたすと、数直線を右へ $b$ だけ進む。'), say('だから $a+b$ は $a$ より大きい。'), say('同じように、$a+b$ は $b$ よりも大きい。')], check: '$1+1=2$ は、どちらの 1 よりも大きい。いちばん小さい正の整数でも、成り立つ。',
  },
  dbl: {
    t: '整数を2倍した数は、もとの数より大きい', head: ['整数', '"2倍"', '"大きい？"'], good: [['3', '6'], ['10', '20']], bad: ['-4', '-8'], badMx: '(-4)×2=-8', badT: '$-8$ は、$-4$ より小さい。', goodMx: ['3×2=6', '10×2=20'],
    off: ['$0.5×2=1$', '0.5 は整数ではないし、2倍したほうが大きいよ'],
    cause: { q: '2倍しても変わらない整数は？', ok: '$0$', ng: [['$1$', '$1×2$ は、いくつ？'], ['$-1$', '$(-1)×2$ は、いくつ？']], t: '負の数を2倍すると、0 から、もっと左へはなれる。0 は変わらない', why: why('なぜ、負の数では小さくなるの？', '2倍すると、0 からのきょりが2倍になる。負の数では、左へ遠ざかるので、小さくなる。', [{ lines: [calc0('(-4)×2=-8'), calc0('0×2=0')], note: '$-8<-4$。0 は、2倍しても 0 のまま' }], '予想を調べるときは、0 と負の数も、かならず試そう。') },
    fix: '**正の**整数を2倍した数は、もとの数より大きい', fixQ: [['負の整数を2倍した数は、もとの数より大きい', '$-4$ で、もう一度たしかめよう'], ['整数を2倍した数は、もとの数より小さい', '$3$ で、たしかめよう']],
    proof: [say('正の整数を $n$ とすると、2倍した数は $2n$。'), calc0('2n-n=n'), say('$n$ は正の数だから、$2n$ は $n$ より $n$ だけ大きい。')], check: '$1×2=2$、$100×2=200$。正の整数なら、たしかに大きくなる。',
  },
} satisfies Record<string, Pr>;
export type PrId = keyof typeof PR;
export const PR_IDS = Object.keys(PR) as PrId[];
function prJob(id: PrId): Job {
  const D: Pr = PR[id];
  const rows = [...D.good, D.bad];
  const fig = (n: number): Scene => exTab(D.head, rows.map((c, i) => ({ c, ok: i < n ? i < 2 : null })), '予想に合うかどうかを、例で調べる表');
  return {
    text: `予想：${D.t}`,
    ask: { text: `次の予想は、正しいか。\n「**${D.t}**」\n正しくなければ、反例をあげて、正しい予想になおそう。` },
    start: '予想が、いつでも成り立つかを調べる',
    solve() {
      const b = steps();
      b.start(say(`予想：${D.t}。`), { label: '予想を読む', goal: '何が「いつでも」なのかを、つかむ', desc: 'まず、条件に合う例を、いくつか調べる', fig: fig(0) });
      b.add(D.goodMx.map((x) => calc0(x)), { label: '例で調べる', goal: '条件に合う数を入れて、調べる', desc: 'この2つは、予想に合っている。でも、ほかの数はどうだろう', fig: fig(2), why: whyExample(), fresh: true });
      b.add([calc0(D.badMx), say(D.badT)], { label: '反例を見つける', goal: '予想がくずれる例を、さがす', desc: '条件に合うのに、予想の通りにならない。これが反例', quiz: choose('この予想の反例は、どれ？', `$${D.badMx}$`, [[`$${D.goodMx[0]}$`, 'これは、予想に合っている例だよ'], D.off, [`$${D.goodMx[1]}$`, 'これは、予想に合っている例だよ']]), fig: fig(3), why: whyCounter(`$${D.badMx}$`), fresh: true });
      b.add(say('だから、この予想は**正しくない**。'), { label: '予想を判断する', goal: '予想が正しいかを、答える', desc: '反例が1つでもあれば、「いつでも」とはいえない', quiz: choose('この予想は？', '正しくない', [['正しい', '反例が1つ見つかったよ。「いつでも」といえるかな？'], ['だいたい正しい', '数学では、例外が1つでもあれば「正しい」とはいわないよ']]), fresh: true });
      b.add(say(`${D.cause.t}。`), { label: 'くずれたわけを考える', goal: 'どんな数のときに、くずれるか調べる', desc: '反例をよく見ると、予想のなおし方が分かる', quiz: choose(D.cause.q, D.cause.ok, D.cause.ng), why: D.cause.why, fresh: true });
      b.add(say(`正しくは「${D.fix}」。`), { label: '予想をなおす', goal: '条件や結論を変えて、正しい文にする', desc: 'くずれた場合を、のぞいたり、言い方を変えたりする', quiz: choose('正しくなおした文は、どれ？', D.fix, D.fixQ), fresh: true });
      b.add(D.proof, { label: '正しいわけを書く', goal: 'なおした予想が、正しいことを示す', desc: D.proofT ?? '今度は、どんな数でもいえる理由になっている', why: why('なおした予想も、説明がいるの？', 'なおした文も、まだ「予想」。理由を書いて、はじめて「いつでも正しい」といえる。', [{ text: '「予想 → 反例 → なおす → 説明する」。この順番で、正しいことだけが残っていくよ。' }]), fresh: true });
      return b.done({ answer: `正しくない（反例 $${D.badMx}$）`, check: `なおした文「${D.fix}」を、別の数でもたしかめた。${D.check}`, doneGoal: '予想を、正しくなおせた！' });
    },
  };
}

export const GUESS: Part[] = [
  {
    kind: {
      k: 'no', name: '予想は正しい？', group: '予想と反例', sub: '2つの数の和・差・積の予想',
      form: '予想「{a}と{b}の{c}は、\nいつでも{d}」は正しい？',
      f: [],
      o: [{ name: '1つめ', items: CIDS.map((v) => ({ v, t: C[v].t })) }, { name: '2つめ', items: CIDS.map((v) => ({ v, t: C[v].t })) }, { name: '計算', items: OP_ITEMS }, { name: '予想', items: TIDS.map((v) => ({ v, t: T[v].t })) }],
      ex: [vals('no', [], ['odd', 'odd', 'add', 'm4']), vals('no', [], ['even', 'even', 'mul', 'm4']), vals('no', [], ['m3', 'm3', 'add', 'm6']), vals('no', [], ['even', 'm3', 'add', 'm5'])],
      note: '自分で考えた予想も、調べられる',
    },
    read: (v) => noJob(rOpt(v, 0, CIDS), rOpt(v, 1, CIDS), rOpt(v, 2, ['add', 'sub', 'mul']), rOpt(v, 3, TIDS)),
  },
  {
    kind: {
      k: 'nos', name: '連続する数の予想', group: '予想と反例', sub: '4つなら、4の倍数？',
      form: '予想「連続する {0} つの{a}の和は、\nいつでも {1} の倍数」は正しい？',
      f: [{ name: '個数', ops: '', size: 's' }, { name: '何の倍数', ops: '', size: 's' }],
      o: [{ name: '数の種類', items: CLS_OPT }],
      ex: [vals('nos', [4, 4], ['int']), vals('nos', [3, 6], ['int']), vals('nos', [3, 6], ['even']), vals('nos', [3, 3], ['odd'])],
    },
    read(v) {
      const k = rInt(v.f[0], '個数', { min: 2, max: 7 });
      const q = rInt(v.f[1], '何の倍数', { min: 1, max: 30 });
      if (q === 1) throw new UserError('どんな整数も1の倍数です。2 から 30 までの数にしてください');
      return nosJob(k, rOpt(v, 0, ['int', 'even', 'odd', 'm3']), q);
    },
  },
  {
    kind: {
      k: 'pr', name: 'いろいろな予想', group: '予想と反例', sub: '素数・0や負の数の見おとし',
      form: '予想「{a}」\nは正しい？',
      f: [],
      o: [{ name: '予想', items: PR_IDS.map((v) => ({ v, t: PR[v].t })) }],
      ex: PR_IDS.map((v) => vals('pr', [], [v])),
    },
    read: (v) => prJob(rOpt(v, 0, PR_IDS)),
  },
];
