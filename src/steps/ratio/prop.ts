/* 比例式を解く、共通の手と「なぜ？」。
 *   （比を簡単にする）→ 外側どうし・内側どうしをかける → かけ算を計算する → 方程式を解く
 * 式だけの問題では1手ずつ、文章題の中では「方程式を解く」を1まとまりにして使う。 */
import { Q, Q1, gcd, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import type { Scene } from '../../figure/scene.ts';
import { LinEq, itemsOf } from '../../kit/algebra.ts';
import { choose, why, type Builder, type GroupOpt, type Ng, type StepOpt } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { mWidth, mx } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { K, isNum, num, propMx, propTxt, rootOf, show, simplest, times, toIntBy, valAt, type Lin, type Prop } from './base.ts';
import { IN, OUT, chips, meetMove, oneTape, twoSides } from './figs.ts';

/* ---- なぜ？ ---- */

/** なぜ、外側の積と内側の積が等しいのか。x が分母に来るときは、数だけの比例式で見せる */
export function whyCross(p: Prop, x: Rat | null): Why {
  /* 数が大きくて、式が画面の幅に入らないときも、数だけの小さい例にする */
  const half = (l: Lin, m: Lin, n: Lin): number => mWidth(mx(`[${l.s}/${m.s}]×${show(m)}×${show(n)}`));
  const one = p[1].s === '1' || p[3].s === '1';
  /* 同じ数があると、「前の数どうし」と「となりどうし」が見分けられないので、数だけの例にする */
  const own = !one && new Set(p.map((l) => l.s)).size === 4 && isNum(p[1]) && isNum(p[3]) && p.every((l) => !l.s.includes('[')) && Math.max(half(p[0], p[1], p[3]), half(p[2], p[3], p[1])) < 11.3;
  const [a, b, c, d] = own ? p.map((l) => l.s) : simpleOf(p, x);
  const B = /[+-]/.test(b) ? `(${b})` : b,
    D = /[+-]/.test(d) ? `(${d})` : d,
    A = /[+-]/.test(a) ? `(${a})` : a,
    C = /[+-]/.test(c) ? `(${c})` : c;
  const wide = (s: string): boolean => mWidth(mx(s)) > 20;
  const mult = `[${a}/${b}]×${B}×${D}=[${c}/${d}]×${B}×${D}`;
  const cut = `[${a}/~{${b}}{1}]×~{${B}}{1}×${D}=[${c}/~{${d}}{1}]×${B}×~{${D}}{1}`;
  return why(
    'なぜ、外側と内側の積が等しいの？',
    '等しい比は、**比の値も等しい**。その等式の両辺に、2つの分母をかけると、かけ算の形になる。',
    [
      ...(own ? [] : [{ text: '数だけの比例式で見てみよう。' }]),
      { lines: ctr(`${A}:${B}=${C}:${D}`) },
      { lines: eq(`[${a}/${b}]`, `[${c}/${d}]`), note: '比の値（前の数 ÷ 後ろの数）で書く' },
      { lines: wide(cut) ? split(mult) : ctr(cut), note: `両辺に $${B}$ と $${D}$ をかけると、分母が消える` },
      { lines: eq(`#d{${A}}×#d{${D}}`, `#c{${C}}×#c{${B}}`), note: '左辺は**外側**の2つ、右辺は**内側**の2つの積になる' },
    ],
    `かける相手は、外側どうし・内側どうし。前の数どうし（$${A}×${C}$）や、となりどうし（$${A}×${B}$）ではないよ。`,
  );
}
const split = (s: string): Line => {
  const [l, r] = s.split('=');
  return eq(l, r);
};
/** 数だけの例。その問題の答えを入れた形だと答えが見えるので、その問題の数の比を、2倍した比とならべる */
function simpleOf(p: Prop, x: Rat | null): string[] {
  const side = isNum(p[0]) && isNum(p[1]) ? [p[0], p[1]] : isNum(p[2]) && isNum(p[3]) ? [p[2], p[3]] : null;
  const s = side ? simplest([side[0].b, side[1].b]) : [2, 3];
  const [a, b] = s.some((n) => n < 0 || n > 60) || s[0] === s[1] || s[1] === 1 ? [2, 3] : s;
  /* 4つの数がぜんぶちがって、問題の答えとも重ならない倍にする */
  const k = [2, 3, 4, 5].find((m) => new Set([a, b, a * m, b * m]).size === 4 && !(x && [a * m, b * m].includes(num(x)))) ?? 5;
  return [a, b, a * k, b * k].map(String);
}

/** なぜ、比の両方に同じ数をかけても（でわっても）よいのか。dec が false なら、小数でなく分数で書く（分数の比の問題） */
export function whyScale(a: Rat, b: Rat, k: number, up: boolean, dec: boolean = true): Why {
  const f = (q: Rat): string => nMx(q, dec);
  const A = up ? qmul(a, Q(k)) : qdiv(a, Q(k)),
    B = up ? qmul(b, Q(k)) : qdiv(b, Q(k));
  const op = up ? '×' : '÷';
  const n = [num(a), num(b)];
  return why(
    up ? `なぜ、両方に ${k} をかけていいの？` : `なぜ、両方を ${k} でわっていいの？`,
    up ? '比は「割合」を表すもの。前の数と後ろの数に**同じ数をかけても**、割合は変わらない。' : '比は「割合」を表すもの。前の数と後ろの数を**同じ数でわっても**、割合は変わらない。',
    [
      n[0] > 0 && n[1] > 0
        ? { play: [oneTape(n[0], n[1], f(a), f(b)), oneTape(n[0], n[1], f(a), f(b), { mark: `${op}${k}` }), oneTape(n[0], n[1], f(A), f(B))], note: '帯の、分かれる所は動かない。書いてある数だけが変わる' }
        : { text: '比の値（前の数 ÷ 後ろの数）が、変わらないからだよ。' },
      { lines: eq(`[${f(a)}/${f(b)}]`, `[${f(a)}${op}${k}/${f(b)}${op}${k}]`), note: up ? '比の値は、分数と同じ。分母と分子に同じ数をかけても、大きさは変わらない' : '比の値は、分数と同じ。分母と分子を同じ数でわっても、大きさは変わらない' },
    ],
    up ? '片方だけにかけたり、同じ数を**たしたり**すると、割合が変わってしまう。' : '片方だけをわったり、同じ数を**ひいたり**すると、割合が変わってしまう。',
  );
}

/* ---- 手 ---- */

export interface PropOpt {
  /** 文章題の中で使う（方程式を解く手を、1まとまりにする）。かけ算の形にする間だけカードの図にして、解くときに、もとの図へもどる */
  fold?: boolean;
  /** x が求まったときの図 */
  done?: (x: Rat) => Scene;
  /** 「x の値は？」の、その問題だけのまちがい */
  ng?: (x: Rat) => (Ng | null | false)[];
  /** 数だけの比を、先に簡単にしない（縮尺の問題など、そのままのほうが意味が分かるとき） */
  raw?: boolean;
  /** 積の手につける、なぜ？ をかえる */
  cross?: Why | null;
}

const vsOf = (p: Prop): string[] => p.map((l) => show(l));

/** 数だけの比を、簡単な整数の比になおす（小数・分数・大きい数のとき）。なおしたあとの比例式を返す */
function tidySide(b: Builder, p: Prop): Prop {
  for (const at of [2, 0] as const) {
    const [m, n] = [p[at], p[at + 1]];
    if (!isNum(m) || !isNum(n) || m.b.n < 0 || n.b.n < 0) continue;
    const frac = m.s.includes('[') || n.s.includes('[');
    const k = toIntBy([m.b, n.b], frac);
    const u = [qmul(m.b, Q(k)), qmul(n.b, Q(k))];
    const g = gcd(u[0].n, u[1].n);
    if (k === 1 && (g === 1 || Math.max(u[0].n, u[1].n) <= 20)) continue;
    const put = (x: Rat, y: Rat): Prop => (at === 0 ? [K(x), K(y), p[2], p[3]] : [p[0], p[1], K(x), K(y)]);
    const mid = put(u[0], u[1]),
      end = put(qdiv(u[0], Q(g)), qdiv(u[1], Q(g)));
    const txt = (q: Prop): string => `${q[at].s}:${q[at + 1].s}`;
    const [ea, eb] = [end[at].s, end[at + 1].s];
    const one = nMx(u[0]) !== ea ? `${ea}:${n.s}` : `${m.s}:${eb}`;
    b.group({
      label: k > 1 ? '整数の比になおす' : '比を簡単にする',
      goal: '数だけの比を、簡単な整数の比になおす',
      desc: `$${txt(p)}$ を $${txt(end)}$ になおす`,
      quiz: choose(
        `$${txt(p)}$ を、簡単な整数の比になおすと？`,
        `$${txt(end)}$`,
        [
          ea !== eb && [`$${eb}:${ea}$`, '比は、順番も大切。前の数は前のままにしよう'],
          ea !== eb && [`$${one}$`, '片方だけでなく、両方の数を同じだけ変えよう'],
          [`$${nMx(qadd(end[at].b, Q1))}:${nMx(qadd(end[at + 1].b, Q1))}$`, 'もう一度、計算を見直そう。両方に同じ数をかけたり、わったりするよ'],
        ],
        undefined,
        (s, t) => ratioVal(s) === ratioVal(t),
      ),
    });
    if (k > 1)
      b.step(ctr(propMx(mid)), {
        label: `比の両方を ${k} 倍`,
        desc: `$${m.s}:${n.s}$ の両方に $${k}$ をかけると、$${u[0].n}:${u[1].n}$`,
        why: whyScale(m.b, n.b, k, true, !frac),
        fig: chips(vsOf(mid), { hot: [at, at + 1] }),
      });
    if (g > 1)
      b.step(ctr(propMx(end)), {
        label: `比の両方を ${g} でわる`,
        desc: `$${u[0].n}$ も $${u[1].n}$ も、$${g}$ でわり切れる`,
        why: whyScale(u[0], u[1], g, false),
        fig: chips(vsOf(end), { hot: [at, at + 1] }),
      });
    return end;
  }
  return p;
}
/** 「2:3」の比の値（選択肢が、たまたま等しい比になっていないかを見る） */
export function ratioVal(s: string): number {
  const v = s
    .replace(/\$/g, '')
    .split(':')
    .map((t) => {
      const m = /^\[(\d+)\/(\d+)\]$/.exec(t);
      return m ? Number(m[1]) / Number(m[2]) : Number(t);
    });
  return Math.round((v[0] / v[1]) * 1e9);
}

/** 1200万のような大きい数は、式を読む道具のけた数をこえるので、数のまま入れる */
const side = (s: string): ReturnType<typeof itemsOf> => (/^\d{8,}$/.test(s) ? itemsOf('1').map((t) => ({ ...t, c: Q(Number(s)) })) : itemsOf(s));
const lineEq = (l: string, r: string, p: Prop): LinEq => new LinEq(side(l), side(r), { v: p.find((q) => !isNum(q))?.v ?? 'x' });

/** 積の形から、方程式を作る。out は、左辺が外側の積か */
export function crossEq(p: Prop): { ord: readonly number[]; out: boolean; E: LinEq; l: string; r: string } {
  /* 両方の積に x があるときは、x の多いほうを左に置く（あとで −x＝… の形にならない） */
  const xs = (l: Lin, m: Lin): Rat => qadd(qmul(l.a, m.b), qmul(l.b, m.a));
  const [xo, xi] = [xs(p[0], p[3]), xs(p[1], p[2])];
  const out = xo.n !== 0 && xi.n !== 0 ? num(xo) >= num(xi) : !isNum(p[0]) || !isNum(p[3]);
  const ord = out ? [0, 3, 1, 2] : [1, 2, 0, 3];
  const l = times(p[ord[0]], p[ord[1]]),
    r = times(p[ord[2]], p[ord[3]]);
  return { ord, out, E: lineEq(l, r, p), l, r };
}
/** 積をならべた式（色と id つき） */
const prodLine = (p: Prop, ord: readonly number[]): Line => {
  const one = (i: number): string => `@p${i}{#${i === 0 || i === 3 ? OUT : IN}{${show(p[i])}}}`;
  return eq(`${one(ord[0])}×${one(ord[1])}`, `${one(ord[2])}×${one(ord[3])}`);
};
/** 積の式をえらぶ問い */
export function askCross(p: Prop, ord: readonly number[], q: string = '次の式は、どれ？'): Quiz[] {
  const f = (i: number, j: number, bare = false): string => `${bare ? p[i].s : show(p[i])}×${show(p[j])}`;
  const [i, j, k, m] = ord;
  const sum = p.findIndex((l) => !isNum(l) && l.b.n !== 0);
  /* かっこをつけわすれた形。式が × の前に来るときも後ろに来るときも、そのまま書く */
  const bare = (a: number, b: number): string => `${p[a].s}×${p[b].s}`;
  const ng: (Ng | false)[] = [
    sum >= 0 && [`$${bare(i, j)}=${bare(k, m)}$`, `$${p[sum].s}$ は、ひとまとまり。かっこをつけてから、かけよう`],
    [`$${f(0, 2)}=${f(1, 3)}$`, '前の数どうし・後ろの数どうしを、かけているよ。いちばん外の2つ、まん中の2つを組にしよう'],
    [`$${f(0, 1)}=${f(2, 3)}$`, '1つの比の中で、かけているよ。＝ をはさんだ、外側・内側の組を見よう'],
    [`$${show(p[0])}+${show(p[3])}=${show(p[1])}+${show(p[2])}$`, '組は合っているけれど、たし算ではなく、かけ算だよ'],
  ];
  /* 同じ数があると、組をまちがえても正しい式になることがある。解が同じになる式は出さない */
  const x = rootOf(p);
  const ok = x ? ng.filter((n) => !n || !holds(n[0], p, x)) : ng;
  return chooseVal(q, `$${f(i, j)}=${f(k, m)}$`, ok, '外側どうし、内側どうしの組ができたね');
}
/** 解を入れると、その式も成り立ってしまうか */
function holds(s: string, p: Prop, x: Rat): boolean {
  const v = p.find((l) => !isNum(l))!.v;
  const num1 = (t: string): number => {
    const e = t
      .replace(/\[([^\]/]*)\/([^\]]*)\]/g, '(($1)/($2))')
      .replace(/(\d|\)|[a-z])(?=[a-z(])/g, '$1*')
      .replace(/×/g, '*')
      .replaceAll(v, `(${x.n}/${x.d})`);
    if (!/^[\d+\-*/().]*$/.test(e)) return NaN;
    return Number(new Function(`return ${e}`)());
  };
  const [l, r] = s.replace(/\$/g, '').split('=').map(num1);
  return Math.abs(l - r) < 1e-9;
}

/** x の値のまちがい：「何倍か」をそのまま答える・差をそろえる・わりわすれる */
export function wrongX(p: Prop, x: Rat, small: boolean = false): (Ng | false)[] {
  const i = p.findIndex((l) => !isNum(l)),
    v = p[i].v;
  const j = i ^ 1,
    c = i ^ 2,
    d = j ^ 2;
  if (p.filter((l) => !isNum(l)).length > 1 || p[i].b.n || !qeq(p[i].a, Q1)) return [];
  const [pj, pc, pd] = [p[j].b, p[c].b, p[d].b];
  const f = (q: Rat): string => `$${v}=${nMx(q, small)}$`;
  /* 「何倍か」は、整数になる向きで見る。整数にならないときは、だれも選ばないので出さない */
  const k = qdiv(pj, pd).d === 1 ? qdiv(pj, pd) : qdiv(pd, pj),
    diff = qadd(pc, qsub(pj, pd)),
    big = qmul(pc, pj),
    rev = qdiv(qmul(pj, pd), pc);
  const ok = (q: Rat): boolean => q.n > 0 && !qeq(q, x) && q.d < 20;
  return [
    ok(k) && k.d === 1 && !qeq(k, Q1) && [f(k), 'それは「何倍か」の数だね。もとの数を、その倍にしよう'],
    ok(diff) && Math.max(num(pj), num(pd), num(pc)) < 5000 && [f(diff), '差をそろえたのかな。比は、同じ数をたしても等しくならないよ'],
    ok(big) && !qeq(pd, Q1) && [f(big), `まだ $${nMx(pd, true)}$ がかかっているよ。$${v}$ の係数でわろう`],
    ok(rev) && num(rev) < 1e6 && [f(rev), 'かける組を、もう一度たしかめよう'],
    ok(qadd(x, Q1)) && [f(qadd(x, Q1)), 'わり算を、もう一度たしかめよう'],
  ];
}

/** 小数の問題か。答えは、小数の問題なら小数、そうでなければ分数で書く */
export const hasDot = (p: Prop): boolean => p.every((l) => l.dec) && p.some((l) => l.s.includes('.'));

/** 比例式を解く。はじめの行（比例式）は、使う側が出しておく。解を返す（1つに決まらなければ null） */
export function solveProp(b: Builder, p0: Prop, o: PropOpt = {}): Rat | null {
  /* 文章題の図。カードの図のあとで、ここへもどす */
  const back = o.fold ? b.figure : undefined;
  const p = o.raw ? p0 : tidySide(b, p0);
  const x = rootOf(p);
  const { ord, out, E, l, r } = crossEq(p);
  const v = p.find((q) => !isNum(q))?.v ?? 'x';
  const dec = p.every((q) => q.dec);
  const names = (is: readonly number[]): string => `$${show(p[is[0]])}$ と $${show(p[is[1]])}$`;
  const grouped = /\(/.test(l + r);
  const hasStep = grouped || !!o.fold;
  const calcDesc = `$${show(p[ord[0]])}×${show(p[ord[1]])}=${l}$、$${show(p[ord[2]])}×${show(p[ord[3]])}=${r}$`;

  /* 1) 組を見つけて、かける */
  b.group({
    label: '外側どうし・内側どうしをかける',
    goal: '比例式を、ふつうの方程式になおす',
    desc: `外側の ${names([0, 3])}、内側の ${names([1, 2])} をかけて、＝ でむすぶ`,
    quiz: askCross(p, ord, '外側どうし・内側どうしをかけた式は？'),
  });
  const cross = o.cross === undefined ? whyCross(p, x) : o.cross;
  b.step(ctr(propMx(p, [OUT, IN, IN, OUT])), { label: '外側と内側の組を見る', desc: `#d{外側}は ${names([0, 3])}。#c{内側}は ${names([1, 2])}`, fig: chips(vsOf(p), { pair: true }) });
  b.step(prodLine(p, ord), { label: '組どうしをかける', desc: `#d{外側}の積と、#c{内側}の積は等しい`, ...meetMove(vsOf(p), ord), ...(cross ? { why: cross } : {}) });

  /* 2) かけ算を計算する */
  const line = E.line();
  const simpleL = E.L.length === 1 && E.L[0].k === 't' && qeq(E.L[0].c, Q1) && E.R.every((t) => t.k === 't' && !Object.keys(t.m).length);
  /* 文章題で、これ以上解く手が無いとき（x＝… になった・解が無い）は、ここで文章題の図にもどす */
  const calcFig: StepOpt = { fig: back && (simpleL || !x) ? back : twoSides(l, r, out) };
  if (hasStep) b.step(line, { label: grouped ? '数を前に書く' : 'かけ算を計算する', desc: grouped ? `かっこの前に数を書いて、× を省く。${calcDesc}` : calcDesc, ...calcFig });
  else {
    const [a1, a2] = [p[ord[0]], p[ord[1]]],
      [c1, c2] = [p[ord[2]], p[ord[3]]];
    const add = isNum(c1) && isNum(c2) ? nMx(qadd(c1.b, c2.b), dec) : null;
    const kNum = isNum(a1) ? a1 : a2;
    b.add(line, {
      label: 'かけ算を計算する',
      goal: '両辺のかけ算を計算して、式を短くする',
      desc: calcDesc,
      ...calcFig,
      quiz: chooseVal('計算すると、どれ？', `$${l}=${r}$`, [
        add !== null && [`$${l}=${add}$`, `$${show(c1)}×${show(c2)}$ は、たし算ではなく、かけ算だよ`],
        isNum(kNum) && isNum(c1) && !qeq(kNum.b, Q1) && [`$${v}+${nMx(kNum.b, dec)}=${r}$`, `$${v}×${nMx(kNum.b, dec)}$ は、$${nMx(kNum.b, dec)}${v}$ と書くよ`],
        !isNum(c1) || !isNum(c2) ? [`$${r}=${nMx(qneg((isNum(kNum) ? kNum : K(1)).b), dec)}${v}$`, '符号が変わる所は、ないよ'] : null,
        add !== null && [`$${l}=${nMx(qmul(qmul(c1.b, c2.b), Q(2)), dec)}$`, `$${show(c1)}×${show(c2)}$ を、もう一度計算しよう`],
      ]),
      why: why('なぜ、かけ算だけで方程式になるの？', '外側の積と内側の積は、**同じ大きさ**。だから ＝ でむすべて、もう「:」が無い、ふつうの方程式になる。', [{ lines: ctr(propTxt(p)), note: '比例式のままだと、計算を進めにくい' }, { lines: line, note: `かけ算になおすと、これまでと同じ解き方で $${v}$ が求められる` }]),
    });
  }
  if (!x) return null;

  /* 3) 方程式を解く */
  const last = o.done?.(x);
  if (simpleL) {
    /* 計算しただけで x＝… になった。図は、答えの図にする手をもう1つ足す */
    if (last) b.step(eq(`#a{${v}}`, nMx(x, hasDot(p0))), { label: 'もとの比にもどして見る', desc: `$${v}=${nMx(x, hasDot(p0))}$ を入れると、2つの比は同じ割合になる`, fig: last });
    return x;
  }
  /* 文章題では、長さや重さを答えるので、割り切れる分数は小数になおしておく */
  const small = nMx(x, true),
    toDec = small !== nMx(x) && (!!o.fold || hasDot(p0));
  const xs = toDec ? small : nMx(x);
  const ng = [...(o.ng?.(x) ?? []), ...wrongX(p, x, !!o.fold || hasDot(p0))].filter(Boolean) as Ng[];
  if (back) {
    /* まとまりの説明にも、小数になおした値を書く */
    const w = { group: (g: GroupOpt) => b.group({ ...g, desc: `$${v}=${toDec ? `${nMx(x)}=` : ''}${xs}$` }), step: (ls: Line | Line[], s?: StepOpt) => b.step(ls, s) } as unknown as Builder;
    E.solve(w, { fold: true, ...(ng.length ? { quiz: false } : {}), fig: () => ({ fig: back }) });
  } else E.solve(b, { ...(last ? { fig: (done: boolean) => (done ? { fig: last } : null) } : {}) });
  if (ng.length) b.ask(chooseVal(`$${v}$ の値は、どれ？`, `$${v}=${xs}$`, ng));
  if (toDec) {
    const turn = { label: '小数になおす', desc: `分数の $${nMx(x)}$ を小数で書くと、$${small}$` };
    if (o.fold) b.step(eq(`#a{${v}}`, small), turn);
    else b.add(eq(`#a{${v}}`, small), { ...turn, goal: '問題の比と同じ、小数の形で書く' });
  }
  return x;
}

/** たしかめ：答えを入れた2つの比が、同じ比になるか */
export function checkProp(p: Prop, x: Rat): string {
  const v = p.find((l) => !isNum(l))!.v;
  const q = p.map((l) => valAt(l, x)),
    dec = hasDot(p);
  const w = (r: Rat): string => (r.n < 0 ? `(${nMx(r, dec)})` : nMx(r, dec));
  const [s, t] = [`${w(q[0])}:${w(q[1])}`, `${w(q[2])}:${w(q[3])}`];
  const head = `$${v}=${nMx(x, dec)}$ を入れると、$${s}=${t}$。`;
  if (q.some((r) => r.n < 0)) return `${head}比の値は、どちらも $${nMx(qdiv(q[0], q[1]))}$ で等しい！`;
  const [m, n] = simplest([q[0], q[1]]);
  const both = [s, t].filter((c) => c !== `${m}:${n}`);
  return both.length === 0 ? `${head}同じ比になった！` : both.length === 1 ? `${head}$${both[0]}$ を簡単にすると $${m}:${n}$。ちゃんと等しい比！` : s === t ? `${head}2つとも同じ比で、ちゃんと等しい！` : `${head}どちらも、簡単にすると $${m}:${n}$。ちゃんと等しい比！`;
}
