/* 偶数・奇数の和・差・積（oe）と、わった余り（rem）。どちらも「q 個ずつの組と、余り」で考える、同じ説明。
 *
 * 見せ方：q 個ずつの組をドットで書く → 2つの数をくっつけると、余りどうしも集まって、新しい組ができる。 */
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { calc, calc0, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { norm, pmul, type Poly } from '../../math/poly.ts';
import type { Scene } from '../../figure/scene.ts';
import { bits, constOf, mod, multi, mxOf, pol, polOf, Shiki, type Job, type Part } from './core.ts';
import { blocks, prodFig } from './figs.ts';
import { whyBorrow, whyCarry, whyExample, whyTwo } from './whys.ts';
import { kindOf } from './s-sum.ts';

export type Op = 'add' | 'sub' | 'mul';
export const OPN: Record<Op, string> = { add: '和', sub: '差', mul: '積' };
export const OPS: Record<Op, string> = { add: '+', sub: '-', mul: '×' };
export const OP_ITEMS = (['add', 'sub', 'mul'] as const).map((v) => ({ v, t: OPN[v] }));
export const calcOp = (a: number, b: number, op: Op): number => (op === 'add' ? a + b : op === 'sub' ? a - b : a * b);
/** 負の数なら、かっこに入れる */
const pn = (v: number): string => (v < 0 ? `(${v})` : `${v}`);

/** q でわると r 余る数 */
export interface Qr {
  q: number;
  r: number;
}
export const exprOf = (c: Qr, v: string): string => mxOf(pol({ [v]: c.q, '': c.r }));
export const polyOf = (A: Qr, B: Qr, op: Op): Poly => {
  const a = polOf(exprOf(A, 'm')),
    b = polOf(exprOf(B, 'n'));
  return op === 'mul' ? pmul(a, b) : norm([...a, ...(op === 'sub' ? b.map((t) => ({ c: { n: -t.c.n, d: t.c.d }, m: t.m })) : b)]);
};

export interface FlowOut {
  k: number;
  rest: number;
  is: string;
  inner: string;
  /** k(…)+rest の形 */
  full: string;
}
export interface FlowOpt {
  /** この数でくくる（省くと、いちばん大きい数でくくる） */
  k?: number;
  head: string;
  goal: string;
  fig?: Scene;
  figEnd?: Scene;
  /** くくったあとの図（全部の組を、1つにまとめて見せる） */
  figK?: Scene;
}

/** 2つの数の和・差・積を、k×(整数)＋余り の形にする。式をつくる所から */
export function pairFlow(S: Shiki, A: Qr, B: Qr, op: Op, o: FlowOpt): FlowOut {
  const ea = exprOf(A, 'm'),
    eb = exprOf(B, 'n');
  const p = polyOf(A, B, op);
  const kd = kindOf(p);
  const k = o.k ?? kd.k,
    rest = o.k ? mod(constOf(p), o.k) : kd.rest;
  const is = rest === 0 ? (k === 2 ? '偶数' : multi(k)) : k === 2 ? '奇数' : `${k} でわると ${rest} 余る数`;
  if (op !== 'mul') {
    const bs = bits([ea, eb], [1, op === 'sub' ? -1 : 1]);
    S.setup(bs, {
      goal: o.goal,
      desc: op === 'sub' ? (B.r ? 'ひく数を、かならずかっこに入れる。前から、うしろをひく' : '前の数から、うしろの数をひく') : A.r || B.r ? '式になっている数は、かっこに入れてたす' : '2つの数を、そのままたす',
      quiz: op === 'sub' && B.r ? choose('2つの数の差を表す式は、どれ？', `$(${ea})-(${eb})$`, [[`$${A.r ? `(${ea})` : ea}-${eb}$`, 'これだと、うしろの項がひかれないよ。ひく数全体を、どう書く？'], [`$(${ea})+(${eb})$`, '「差」は、たし算ではないよ']]) : undefined,
      head: o.head,
      fig: o.fig,
    });
    S.simplify(bs, { fig: o.figEnd, desc: op === 'add' ? `同じ文字の項はないので、数だけまとめる。$${mxOf(p)}$` : `数の項をまとめると、$${mxOf(p)}$` });
    const c = constOf(p);
    const inner = S.factor(p, k, {
      rest,
      figm: A.r || B.r ? undefined : o.figEnd,
      fig: o.figK,
      ng: rest
        ? [c !== rest && c > 0 ? [`$${k}(m${op === 'sub' ? '-' : '+'}n)+${c}$`, `$${c}$ の中に、$${k}$ がまだ入っているよ`] : null, [`$${k}(${mxOf(pol({ m: A.q / k, n: ((op === 'sub' ? -1 : 1) * B.q) / k, '': rest }))})$`, `$${rest}$ は ${k} でわりきれないよ。かっこの外に残そう`]]
        : [],
      why: c >= k ? whyCarry(k, c) : c < 0 && rest ? whyBorrow(k, c, rest) : undefined,
    });
    return { k, rest, is, inner, full: `${k}(${inner})${rest ? `+${rest}` : ''}` };
  }
  /* 積 */
  const lump = !!(A.r && B.r);
  const nm = multi(k);
  const w: [string, number] = [`${A.q}m`, A.r],
    h: [string, number] = [`${B.q}n`, B.r];
  const f = (stage: 0 | 1 | 2): Scene => prodFig({ w, h, stage, name: nm, alt: `たて ${eb}、よこ ${ea} の長方形${stage ? 'を、切り分けた図' : ''}` });
  const pa = A.r ? `(${ea})` : ea,
    pb = B.r ? `(${eb})` : eb;
  const first = `${pa}×${pb}`;
  S.A.push(say(o.head), calc0(first));
  S.b.add([say(o.head), calc0(first)], { label: '式をつくる', goal: o.goal, desc: '積を、長方形の面積と見る。よこが1つめ、たてが2つめの数', fig: f(0), fresh: true });
  if (!lump) {
    const t = mxOf(p);
    const one = p.length === 1;
    const [mono, x, y] = A.r ? [`${B.q}n`, `${A.q}m`, A.r] : [`${A.q}m`, `${B.q}n`, B.r];
    const v = A.r ? 'n' : 'm',
      c0 = A.r ? B.q : A.q;
    S.b.add(calc(t), {
      label: one ? 'かけ算をする' : '分配法則でかける',
      goal: one ? '数は数、文字は文字でかける' : 'かっこの中の、どちらの項にもかける',
      desc: one ? `$${A.q}×${B.q}=${A.q * B.q}$、$m×n=mn$` : `$${mono}$ を、$${x}$ にも $${y}$ にもかける`,
      quiz: chooseVal('かけ算をすると、どれ？', `$${t}$`, one
        ? [[`$${A.q + B.q}mn$`, '係数どうしは、たすのではなく、かけるよ'], [`$${A.q * B.q}(m+n)$`, '$m×n$ は、文字のたし算ではないよ'], [`$${A.q}mn$`, 'どちらの係数も、かけよう']]
        : [[`$${A.q * B.q}mn+${y}$`, `うしろの $${y}$ にも、$${mono}$ をかけよう`], [`$${A.q * B.q}mn+${y + c0}${v}$`, `$${c0}×${y}$ は、いくつかな？`], [`$${A.q + B.q}mn+${c0 * y}${v}$`, '係数どうしは、かけるよ']]),
      why: one ? undefined : whyLump(f),
      fig: f(1),
    });
    S.A.push(calc(t));
    const inner = S.factor(p, k, { fig: f(2) });
    return { k, rest, is, inner, full: p.length === 1 ? (/^\d/.test(inner) ? `${k}×${inner}` : `${k}${inner}`) : `${k}(${inner})` };
  }
  /* (2m+1)(2n+1)：うしろのかっこを、1つのかたまりと見て、分配法則を使う */
  const q = A.q,
    r1 = A.r,
    r2 = B.r;
  const M = `#d{(${eb})}`;
  const l1 = `${q}m×${M}+${r1}×${M}`;
  const l2 = `${q}m×(${eb})+${r1 * q === 1 ? '' : r1 * q}n+${r1 * r2}`;
  const c = r1 * r2,
    up = (c - rest) / q;
  const inn = `m(${eb})+${r1 === 1 ? '' : r1}n${up ? `+${up}` : ''}`;
  const full = `${q}\\{${inn}\\}${rest ? `+${rest}` : ''}`;
  S.b.group({
    label: 'かたまりと見てかける',
    goal: 'うしろのかっこを1つの数と見て、分配法則',
    desc: `$(${eb})$ を1つのかたまりと見て、$${q}m$ と $${r1}$ にかける`,
    quiz: chooseVal('分配法則を使うと、どうなる？', `$${q}m×(${eb})+${r1}×(${eb})$`, [
      [`$${q}m×(${eb})+${r1}$`, `かたまりは、$${r1}$ にもかけよう`],
      [`$${q}m×${q}n+${r1}×${r2}$`, 'たてとよこを切った、4つの部分のうち、2つしか入っていないよ'],
    ]),
  });
  S.b.step(calc(l1), { label: 'かたまりと見て分ける', desc: `面積で見ると、よこを $${q}m$ と $${r1}$ に切ったことになる`, fig: f(1), why: whyLump(f) });
  S.b.step(calc(l2), { label: 'うしろを計算する', desc: `$${r1}×(${eb})=${r1 * q}n+${c}$。前の $${q}m×(${eb})$ は、${nm}なので、そのままでよい`, fig: f(2) });
  S.A.push(calc(`${q}m×(${eb})+${r1}×(${eb})`), calc(l2));
  S.b.group({
    label: rest ? 'くくって、残りを出す' : `${q}でくくる`,
    goal: rest ? `${q}×(整数)＋${rest} の形にする` : `${nm}だと分かる形にする`,
    desc: `$${q}$ でくくれる所だけをくくる${rest ? `。残りは $${rest}$` : ''}`,
    quiz: chooseVal(rest ? `$${q}×(整数)+${rest}$ の形は、どれ？` : `$${q}×(整数)$ の形は、どれ？`, `$${full}$`, [
      c !== rest ? [`$${q}\\{m(${eb})+${r1 === 1 ? '' : r1}n\\}${rest ? `+${rest}` : ''}$`, rest ? `$${c}$ から $${rest}$ をとった残りも、$${q}$ でくくって入れよう` : `$${c}$ も、$${q}$ でわって、かっこに入れよう`] : null,
      [`$${q}\\{m(${eb})+${r1 * q}n${up ? `+${up}` : ''}\\}${rest ? `+${rest}` : ''}$`, `$${r1 * q}n$ も、$${q}$ でわってから、かっこに入れよう`],
      rest ? [`$${q}\\{m(${eb})+${r1 === 1 ? '' : r1}n+${rest}\\}$`, `$${rest}$ は、$${q}$ でわりきれないよ`] : null,
    ]),
  });
  /* 余りが無いときは、分けても式が変わらないので、この手は出さない */
  if (up && rest) S.b.step(calc(`${q}m×(${eb})+${r1 * q}n+${c - rest}+#b{${rest}}`), { label: '数を分ける', desc: `$${c}$ を、$${q}$ の倍数の $${c - rest}$ と、残りの $${rest}$ に分ける` });
  S.b.step(calc(`#c{${q}}\\{${inn}\\}${rest ? `+#b{${rest}}` : ''}`), { label: 'かっこの外に出す', desc: `どの項からも $${q}$ を外に出す${rest ? '' : `（$${c}=${q}×${up}$）`}。かっこが二重になるので、外がわは中かっこにする`, why: c >= q ? whyCarry(q, c, 'かけた') : undefined });
  S.A.push(calc(full));
  return { k, rest, is, inner: inn, full };
}
/** なぜ、かたまりと見ていいの？（面積） */
function whyLump(f: (s: 0 | 1 | 2) => Scene): Why {
  return why('なぜ、分けてかけていいの？', 'かけ算は、長方形の面積と同じ。長方形を切って、あとでたしても、全体の広さは変わらない。', [{ play: [f(0), f(1), f(2)], note: '切り分けた部分を全部たすと、もとの長方形にもどる' }, { lines: [calc0('12×13=10×13+2×13'), calc('130+26'), calc('156')], note: '数の計算でも、12 を 10 と 2 に分けて、それぞれにかけていい' }]);
}

/* ---- 1問 ---- */

interface Spec {
  A: Qr;
  B: Qr;
  op: Op;
  /** 偶数・奇数の問題か */
  oe: boolean;
}
export const numName = (c: Qr): string => (c.q === 2 ? (c.r ? '奇数' : '偶数') : c.r ? `${c.q} でわると ${c.r} 余る数` : `${c.q} でわりきれる数`);

/** 例の組。差のときは、前のほうを大きくする */
const examples = (A: Qr, B: Qr, op: Op): [number, number][] => {
  const ms = op === 'sub' ? [[3, 1], [5, 2], [4, 0]] : op === 'mul' ? [[1, 2], [3, 1], [2, 2]] : [[1, 2], [3, 1], [2, 4]];
  return ms.map(([m, n]) => [A.q * m + A.r, B.q * n + B.r]);
};

function modJob({ A, B, op, oe }: Spec): Job {
  const q = A.q;
  const na = numName(A),
    nb = numName(B);
  const same = na === nb;
  const who = same ? `2つの${na}` : `${na}と${nb}`;
  const on = OPN[op];
  const what = same ? `${who}の${on}` : `${who}の${on}`;
  const ea = exprOf(A, 'm'),
    eb = exprOf(B, 'n');
  const ex = examples(A, B, op);
  const rs = ex.map(([a, b]) => calcOp(a, b, op));
  const rest = mod(calcOp(A.r, B.r, op), q);
  const is = rest ? (q === 2 ? '奇数' : `${q} でわると ${rest} 余る数`) : q === 2 ? '偶数' : multi(q);
  const [a0, b0] = ex[0];
  const cols = (v: number): number => Math.floor(v / q);
  const figEx: Scene =
    op === 'mul'
      ? prodFig({ w: [`${q * cols(a0)}`, A.r], h: [`${q * cols(b0)}`, B.r], stage: 0, name: multi(q), alt: `${a0} と ${b0} の積を、長方形で表した図` })
      : blocks(q, [{ id: 'a', cols: cols(a0), r: A.r, t: `${a0}` }, { id: 'b', cols: cols(b0), r: B.r, t: `${b0}` }], 'two', `${a0} と ${b0} を、${q} 個ずつの組に分けた図`);
  const figLet: Scene =
    op === 'mul'
      ? prodFig({ w: [`${q}m`, A.r], h: [`${q}n`, B.r], stage: 0, name: multi(q), alt: `よこ ${ea}、たて ${eb} の長方形` })
      : blocks(q, [{ id: 'a', cols: 'm', r: A.r, t: ea }, { id: 'b', cols: 'n', r: B.r, t: eb }], 'two', `${ea} と ${eb} を、${q} 個ずつの組で表した図`);
  const borrow = op === 'sub' && A.r < B.r;
  const figEnd: Scene | undefined =
    op === 'mul' ? undefined : blocks(q, [{ id: 'a', cols: 'm', r: A.r }, { id: 'b', cols: 'n', r: B.r }], op === 'add' ? 'sum' : 'dif', op === 'add' ? '2つの数を合わせて、組と余りをまとめた図' : 'ひいた残りの、組と余りの図', { left: borrow ? 'm-n-1' : 'm-n' });
  const figK: Scene | undefined =
    op === 'add' ? blocks(q, [{ id: 'a', cols: 'm', r: A.r }, { id: 'b', cols: 'n', r: B.r }], 'sum', `全部の組を、1つのまとまりとして見た図`, { join: A.r + B.r >= q ? 'm+n+1' : 'm+n' }) : undefined;
  const tn = (c: Qr): string => (c.r ? `${q}でわると${c.r}余る数` : multi(q));
  const title = oe ? `${same ? `${na}と${nb}` : who}の${on}` : same ? (A.r ? `${q}でわると${A.r}余る2つの数の${on}` : `2つの${multi(q)}の${on}`) : A.r && B.r ? `${tn(A)}と${B.r}余る数の${on}` : `${tn(A)}と、${tn(B)}の${on}`;

  const l1 = oe ? `$m$、$n$ を整数とすると、${who}は、` : `$m$、$n$ を整数とすると、2つの数は、`;
  const l2 = `$${ea}$、$${eb}$ と表せる。`;
  const letNg: Ng[] = [[`$${exprOf(A, 'n')}$、$${eb}$`, A.r === B.r ? '同じ文字には、同じ数が入るよ。2つが同じ数のときしか、表せないね' : '同じ文字だと、2つの数の差が、いつも同じになってしまうよ']];
  if (A.r || B.r) letNg.push([`$${q}m$、$${q}n$`, `余りの分も、式に入れよう`]);
  letNg.push([`$${exprOf({ q: 1, r: A.r }, 'm')}$、$${exprOf({ q: 1, r: B.r }, 'n')}$`, `$m=${A.r === 0 ? 1 : q === 2 ? 1 : 2}$ のとき、${na}になっているかな？`]);
  if (A.r && B.r && q > 2) letNg.push([`$${A.r}m+${q}$、$${B.r}n+${q}$`, `${q} 個ずつの組が $m$ 組あると、何個になる？`]);

  return {
    text: title,
    ask: { text: oe ? `${what}は、偶数か、奇数か。\n文字を使って説明しよう。` : `${same ? `${na}が2つある。` : `${na}と、${nb}がある。`}\nこの2つの数の${on}を ${q} でわった余りを求め、文字を使って説明しよう。` },
    start: oe ? '偶数か奇数かを、文字で説明する' : '余りがいくつになるか、文字で説明する',
    solve() {
      const b = steps(),
        S = new Shiki(b);
      b.start(calc0(`${a0}${OPS[op]}${b0}`), {
        label: '問題を読む',
        goal: oe ? '偶数か奇数か、予想する' : '余りがいくつか、予想する',
        desc: op === 'mul' ? `たとえば、$${a0}$ と $${b0}$。積は、長方形の面積と同じ` : `たとえば、$${a0}$ と $${b0}$。たてに ${q} 個で1組にすると、だいだいの点が余り`,
        fig: figEx,
      });
      const show = (i: number): string => `${ex[i][0]}${OPS[op]}${ex[i][1]}=${rs[i]}`;
      if (oe)
        S.example([0, 1, 2].map(show), {
          desc: `答えは $${rs.join(', ')}$。どれも${is}だ`,
          quiz: choose(`$${rs[0]}$、$${rs[1]}$、$${rs[2]}$ に、共通するのは？`, is, [
            [rest ? '偶数' : '奇数', '2でわりきれるか、たしかめよう'],
            ...[3, 4, 5].filter((x) => rs.some((v) => v % x)).map((x) => [multi(x), `$${rs.find((v) => v % x)}$ は、${x} でわりきれるかな？`] as Ng),
          ]),
          why: whyExample(),
        });
      else
        S.example(
          [0, 1, 2].map((i) => `${show(i)}` + (rs[i] < 0 ? '' : ` " → 余り "${mod(rs[i], q)}`)),
          {
            desc: `$${rs[0]}=${q}×${Math.floor(rs[0] / q)}${rest ? `+${rest}` : ''}$。どの例も、余りは $${rest}$`,
            quiz: choose(`$${rs[0]}$、$${rs[1]}$、$${rs[2]}$ を $${q}$ でわった余りは？`, rest ? `どれも $${rest}$` : `どれも $0$（わりきれる）`, [
              op !== 'sub' && calcOp(A.r, B.r, op) >= q ? [`どれも $${calcOp(A.r, B.r, op)}$`, `余りは、わる数の ${q} より小さいよ`] : null,
              [`どれも $${mod(rest + 1, q)}$`, `$${rs[0]}$ の中に、$${q}$ がいくつ入るか、数えてみよう`],
              ['例によってちがう', '3つとも、わり算をしてみよう'],
            ]),
            why: whyExample(),
          },
        );
      S.letters([l1, l2], {
        desc: `関係のない2つの数だから、$m$ と $n$ の**別の文字**を使う`,
        quiz: choose(`${same && oe ? who : 'この2つの数'}を、文字で表すと？`, `$${ea}$、$${eb}$`, letNg),
        fig: figLet,
        why: whyTwo((n) => q * n + A.r, (n) => q * n + B.r, ea, eb, A.r === B.r ? '同じ数どうし' : `差が ${Math.abs(A.r - B.r)} の数`, 2, 5),
      });
      const out = pairFlow(S, A, B, op, { k: q, head: `この2つの数の${on}は、`, goal: `2つの数の${on}を、文字の式で表す`, fig: figLet, figEnd, figK });
      const ends = `${is}になる`;
      const what2 = oe ? what : `この2つの数の${on}`;
      S.conclude({ inner: out.inner, k: q, rest, is, what: what2, ends, full: out.full });
      S.sheet({
        what: what2,
        ends,
        wrong: [
          rest ? [`${what2}は、${multi(q)}になる`, `式のうしろに $+${rest}$ が残っているよ`] : [`${what2}は、${q === 2 ? '奇数' : `${q} でわると 1 余る数`}になる`, `式は、$${q}×$（整数）の形になったよ`],
          [`$m$ と $n$ は、${is}になる`, '$m$ と $n$ は、どんな整数でもよい数だったね'],
        ],
      });
      const m = 6,
        n = op === 'sub' ? 9 : 4;
      const x = q * m + A.r,
        y = q * n + B.r,
        z = calcOp(x, y, op);
      const chk = rest ? `$${z}=${q}×${pn((z - rest) / q)}+${rest}$` : `$${z}=${q}×${pn(z / q)}$`;
      const more = oe && op === 'mul' && !A.r && !B.r ? '\n$4mn=4×mn$ とも書けるから、4の倍数でもあるよ。' : op === 'sub' && z < 0 ? '\n前の数のほうが小さくて、差が負の数になるときも、同じきまりが成り立つ。' : '';
      return b.done({
        answer: oe ? is : rest ? `余りは $${rest}$` : `余りは $0$（${multi(q)}）`,
        check: `例に出ていない数でも試そう。$${x}${OPS[op]}${y}=${z}$ で、${chk}。たしかに、${is}。${more}`,
        doneGoal: '「いつでも」といえた！',
      });
    },
  };
}

export const OE: Part[] = [
  {
    kind: {
      k: 'oe',
      name: '偶数と奇数の計算',
      group: '偶数・奇数・余り',
      sub: '奇数と奇数の和は？ 積は？',
      form: '{a}と{b}の{c}は、\n偶数？ 奇数？',
      f: [],
      o: [
        { name: '1つめ', items: [{ v: 'odd', t: '奇数' }, { v: 'even', t: '偶数' }] },
        { name: '2つめ', items: [{ v: 'odd', t: '奇数' }, { v: 'even', t: '偶数' }] },
        { name: '計算', items: OP_ITEMS },
      ],
      ex: [vals('oe', [], ['odd', 'odd', 'add']), vals('oe', [], ['even', 'odd', 'add']), vals('oe', [], ['odd', 'odd', 'sub']), vals('oe', [], ['even', 'odd', 'mul']), vals('oe', [], ['odd', 'odd', 'mul'])],
    },
    read(v: Vals) {
      const c = (i: number): Qr => ({ q: 2, r: rOpt(v, i, ['odd', 'even']) === 'odd' ? 1 : 0 });
      return modJob({ A: c(0), B: c(1), op: rOpt(v, 2, ['add', 'sub', 'mul']), oe: true });
    },
  },
  {
    kind: {
      k: 'rem',
      name: 'わった余り',
      group: '偶数・奇数・余り',
      sub: '余りが分かっている2つの数',
      form: '{0} でわると {1} 余る数と、\n{2} 余る数の{a}を、\n同じ数でわった余りは？',
      f: [{ name: 'わる数', ops: '', size: 's' }, { name: '1つめの余り', ops: '', size: 's' }, { name: '2つめの余り', ops: '', size: 's' }],
      o: [{ name: '計算', items: OP_ITEMS }],
      ex: [vals('rem', [3, 1, 2], ['add']), vals('rem', [5, 3, 4], ['add']), vals('rem', [4, 1, 3], ['sub']), vals('rem', [5, 2, 4], ['mul'])],
      note: 'わる数は 3 から 9 まで。余りは、わる数より小さい数',
    },
    read(v: Vals) {
      const q = rInt(v.f[0], 'わる数', { min: 3, max: 9 });
      const r = (i: number, n: string): number => rInt(v.f[i], n, { min: 0, max: q - 1 });
      return modJob({ A: { q, r: r(1, '1つめの余り') }, B: { q, r: r(2, '2つめの余り') }, op: rOpt(v, 0, ['add', 'sub', 'mul']), oe: false });
    },
  },
];
