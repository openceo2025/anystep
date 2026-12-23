/* 「2本の線分の比が等しい」図の解き方。ピラミッド形・砂時計形・3本の平行線・角の二等分線は、どれもこの形になる。
 *
 *   1本の線分を u（上）・l（下）・w（全体）に分けて、もう1本も同じように分ける。base は平行な辺（DE と BC など）。
 *   分かっている長さと、求める長さから、「どの比の式を立てればよいか」を自動でさがす。
 *   全体が要るのに分からないときは、先にたし算・ひき算の手を入れる。 */
import { UserError } from '../../core/step.ts';
import { choose, type Builder } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import type { Pen } from '../../math/m.ts';
import { Q, less, low, nt, nv, qadd, qdiv, qeq, qmul, qnum, qsub, type Rat } from './base.ts';
import type { Desk, Hi, Lab, Look } from './fig.ts';
import { prop, t4, type T4 } from './prop.ts';

export type Part3 = 'u' | 'l' | 'w';
export interface Row3 {
  u: string;
  l: string;
  /** 全体の名前。角の二等分線の AB と AC のように、つながっていない2つの辺なら空 */
  w: string;
}
export type Base3 = Partial<Record<Part3, string>>;
export interface Two {
  rows: [Row3, Row3];
  base?: Base3;
}
export const PEN3: Record<Part3, Pen> = { u: 'a', l: 'b', w: 'd' };
const PARTS: Part3[] = ['u', 'l', 'w'];
type Vals3 = Map<string, Rat>;
const third = (p: Part3, a: Rat, b: Rat): Rat => (p === 'w' ? qadd(a, b) : qsub(a, b));

/** 分かっている値から言えることを、ぜんぶ出す（図をかくときと、まちがいの式をえらぶときに使う） */
export function closure(o: Two, v: Vals3): { all: Vals3; r: Rat | null } {
  const all = new Map(v);
  let r: Rat | null = null; // u ÷ w
  const { rows, base } = o;
  const rate = (g: (p: Part3) => Rat | undefined): Rat | null => {
    const [u, l, w] = PARTS.map(g);
    if (u && w) return qdiv(u, w);
    if (u && l) return qdiv(u, qadd(u, l));
    if (l && w) return qdiv(qsub(w, l), w);
    return null;
  };
  for (const x of [...rows, base ?? {}] as Base3[]) r ??= rate((p) => (x[p] ? all.get(x[p]!) : undefined));
  if (r)
    for (const x of [...rows, base ?? {}] as Base3[]) {
      const k: Record<Part3, Rat> = { u: r, l: qsub(Q(1), r), w: Q(1) };
      const p = PARTS.find((q) => x[q] && all.has(x[q]!));
      if (!p) continue;
      const s = qdiv(all.get(x[p]!)!, k[p]);
      for (const q of PARTS) if (x[q] && !all.has(x[q]!)) all.set(x[q]!, qmul(s, k[q]));
    }
  return { all, r };
}

type Move =
  | { k: 'sum'; t: string; p: Part3; a: string; b: string }
  | { k: 'conv'; src: Base3; from: [Part3, Part3]; to: [Part3, Part3] }
  | { k: 'prop'; src: Base3; dst: Base3; pair: [Part3, Part3]; known: Part3; t: Part3; ratio: boolean };
const order = (a: Part3, b: Part3): [Part3, Part3] => (PARTS.indexOf(a) < PARTS.indexOf(b) ? [a, b] : [b, a]);

/** 線分 t を求める手。求められないときは null */
function plan(o: Two, v: Vals3, t: string): Move[] | null {
  const has = (x: Base3, p: Part3): boolean => !!x[p] && v.has(x[p]!);
  const sum = (x: Base3, p: Part3): Move | null => {
    const [a, b] = PARTS.filter((q) => q !== p);
    if (!x[p] || !has(x, a) || !has(x, b)) return null;
    return p === 'w' ? { k: 'sum', t: x[p]!, p, a: x[a]!, b: x[b]! } : { k: 'sum', t: x[p]!, p, a: x.w!, b: x[p === 'u' ? 'l' : 'u']! };
  };
  const dst = ([...o.rows, o.base ?? {}] as Base3[]).find((x) => PARTS.some((p) => x[p] === t))!;
  const tp = PARTS.find((p) => dst[p] === t)!;
  const s0 = dst === o.base ? null : sum(dst, tp);
  if (s0) return [s0];
  const known = PARTS.find((p) => p !== tp && has(dst, p));
  if (!known) return null;
  const pair = order(known, tp);
  const srcs = ([...o.rows, ...(o.base ? [o.base] : [])] as Base3[]).filter((x) => x !== dst);
  const end = (src: Base3, ratio: boolean): Move => ({ k: 'prop', src, dst, pair, known, t: tp, ratio });
  for (const s of srcs) if (has(s, pair[0]) && has(s, pair[1])) return [end(s, false)];
  for (const s of srcs)
    if (s !== o.base && s.w)
      for (const p of pair) {
        const m = sum(s, p);
        if (m) return [m, end(s, false)];
      }
  for (const s of srcs) {
    const ks = PARTS.filter((p) => has(s, p));
    if (ks.length === 2) return [{ k: 'conv', src: s, from: [ks[0], ks[1]], to: pair }, end(s, true)];
  }
  return null;
}

/** 長さどうしが合っているか（たし算・等しい比）。合わなければ、わけを言って断る */
export function checkTwo(o: Two, v: Vals3, why: string): void {
  for (const x of o.rows) {
    if (!x.w) continue;
    const [u, l, w] = PARTS.map((p) => v.get(x[p]));
    if (w && u && !less(u, w)) throw new UserError(`${x.u} は ${x.w} の一部です。${x.u} を ${x.w} より短くしてください`);
    if (w && l && !less(l, w)) throw new UserError(`${x.l} は ${x.w} の一部です。${x.l} を ${x.w} より短くしてください`);
    if (u && l && w && !qeq(qadd(u, l), w)) throw new UserError(`${x.u} と ${x.l} をたすと ${nt(qadd(u, l))} で、${x.w} の ${nt(w)} と合いません。どれか1つを空にするか、長さを見なおしてください`);
  }
  if (o.base?.u && o.base.w) {
    const [u, w] = [v.get(o.base.u), v.get(o.base.w)];
    if (u && w && !less(u, w)) throw new UserError(`${o.base.u} は ${o.base.w} より短くなります。長さを見なおしてください`);
  }
  let r: Rat | null = null,
    from = '';
  for (const x of [...o.rows, o.base ?? {}] as Base3[]) {
    const ks = PARTS.filter((p) => x[p] && v.has(x[p]!));
    if (ks.length < 2) continue;
    const m = new Map(ks.map((p) => [x[p]!, v.get(x[p]!)!]));
    const q = closure({ rows: [x as Row3, x as Row3] }, m).r!;
    const nm = `${x[ks[0]]} と ${x[ks[1]]}`;
    if (r && !qeq(r, q)) throw new UserError(`${from} の比と、${nm} の比が合わないので、${why}。長さを見なおしてください`);
    [r, from] = [q, nm];
  }
}

export interface TwoLook {
  /** その比の式を立てるときに、色をぬる三角形など */
  look?: (dst: Base3, src: Base3, pair: [Part3, Part3]) => Look;
  /** 立てた式のわけ */
  why: (dst: Base3, src: Base3, pair: [Part3, Part3]) => Why | null;
  /** まとまりの説明 */
  desc: (dst: Base3, src: Base3, pair: [Part3, Part3]) => string;
  /** 比の式の問いの、まちがいの候補。線分の名前4つと、一言 */
  bad: (dst: Base3, src: Base3, q: readonly [string, string, string, string]) => [string, string, string, string, string][];
  /** 全体に対する比を使うときの、値のまちがい */
  slip?: boolean;
}

/** 分からない長さを、順に求める。targets は [線分の名前, 書き方（x・y）] */
export function solveTwo(b: Builder, d: Desk, o: Two, given: Vals3, targets: readonly (readonly [string, string])[], t: TwoLook, seen: Set<string>): Vals3 {
  const v = new Map(given);
  const full = closure(o, v).all;
  const rest = [...targets];
  while (rest.length) {
    const ps = rest.map((x) => plan(o, v, x[0]));
    /* 手の少ないほうから求める */
    let k = -1;
    ps.forEach((p, i) => {
      if (p && (k < 0 || p.length < ps[k]!.length)) k = i;
    });
    const [name, letter] = rest[k];
    rest.splice(k, 1);
    let ratio: [number, number] | null = null;
    for (const m of ps[k]!) {
      if (m.k === 'sum') sumStep(b, d, v, m, m.t === name ? letter : null);
      else if (m.k === 'conv') ratio = convStep(b, d, v, m, seen);
      else v.set(name, propStep(b, d, v, full, m, ratio, letter, t, seen));
    }
  }
  return v;
}
/** 解けるかどうかだけを、先に調べる */
export function canTwo(o: Two, given: Vals3, targets: readonly string[]): { ok: boolean; onlySum: boolean } {
  const v = new Map(given);
  const { all } = closure(o, v);
  const rest = new Set(targets);
  let onlySum = true;
  for (let go = true; go && rest.size; ) {
    go = false;
    for (const x of rest) {
      const p = plan(o, v, x);
      if (!p) continue;
      if (p.some((m) => m.k !== 'sum')) onlySum = false;
      for (const m of p) if (m.k === 'sum') v.set(m.t, all.get(m.t) ?? third(m.p, v.get(m.a)!, v.get(m.b)!));
      v.set(x, all.get(x) ?? v.get(x)!);
      rest.delete(x);
      go = true;
    }
  }
  return { ok: !rest.size, onlySum };
}

function sumStep(b: Builder, d: Desk, v: Vals3, m: Extract<Move, { k: 'sum' }>, letter: string | null): void {
  const a = v.get(m.a)!,
    c = v.get(m.b)!,
    r = third(m.p, a, c),
    op = m.p === 'w' ? '+' : '-';
  const [pa, pc]: [Pen, Pen] = m.p === 'w' ? ['a', 'b'] : ['d', m.p === 'u' ? 'b' : 'a'];
  const hi: Hi[] = [
    { s: m.a, pen: pa },
    { s: m.b, pen: pc, hot: true },
  ];
  b.group({
    label: `${m.t} の長さを出す`,
    goal: letter ? `残りの ${letter} も求める` : `比の式に使う ${m.t} の長さを、先に求める`,
    desc: m.p === 'w' ? `$${m.t}$ は、$${m.a}$ と $${m.b}$ を合わせた長さ` : `$${m.t}$ は、$${m.a}$ から $${m.b}$ をのぞいた長さ`,
    quiz: choose(`$${m.t}$ の長さは、どうやって出す？`, `$${m.a}${op}${m.b}$`, [
      m.p === 'w' ? [`$${m.a}-${m.b}$`, `図で見ると、$${m.t}$ は $${m.a}$ より長いよ`] : [`$${m.a}+${m.b}$`, `図で見ると、$${m.t}$ は $${m.a}$ の一部だよ`],
      [`$${m.a}×${m.b}$`, '長さどうしをかけると、面積になってしまうよ'],
    ]),
  });
  b.step(ctr(`${m.t}=#${pa}{${m.a}}${op}#${pc}{${m.b}}`), { label: '式を立てる', desc: m.p === 'w' ? `$${m.a}$ と $${m.b}$ をつなぐと $${m.t}$` : `$${m.a}$ から $${m.b}$ をひくと $${m.t}$`, fig: d.look({ hi }) });
  d.put(m.t, nv(r), letter ? 'e' : 'd');
  b.step(ctr(`${letter ? `#e{${letter}}` : m.t}=${nv(a)}${op}${nv(c)}=${nv(r)}`), { label: '計算する', desc: `$${m.t}=${nv(r)}'cm'$。図に書きこむ`, fig: d.look({ hi: [{ s: m.t, pen: letter ? 'e' : 'd', hot: true }] }) });
  v.set(m.t, r);
}

const numOf = (p: Part3, k: Record<Part3, number>): number => k[p];
function convStep(b: Builder, d: Desk, v: Vals3, m: Extract<Move, { k: 'conv' }>, seen: Set<string>): [number, number] {
  const [p, q] = m.from,
    [x, y] = m.to;
  const A = v.get(m.src[p]!)!,
    B = v.get(m.src[q]!)!;
  const [a, c] = low(A, B);
  const kk: Record<Part3, number> = { u: 0, l: 0, w: 0 };
  kk[p] = a;
  kk[q] = c;
  const miss = PARTS.find((r) => r !== p && r !== q)!;
  kk[miss] = miss === 'w' ? kk.u + kk.l : miss === 'u' ? kk.w - kk.l : kk.w - kk.u;
  const mk = miss === 'w' ? `${kk.u}+${kk.l}` : miss === 'u' ? `${kk.w}-${kk.l}` : `${kk.w}-${kk.u}`;
  const cl = (r: Part3, s: string | number): string => `#${PEN3[r]}{${s}}`;
  const segs = [m.src[p]!, m.src[q]!];
  const rings: Lab[] = [
    { s: segs[0], r: `${a}`, rpen: PEN3[p] },
    { s: segs[1], r: `${c}`, rpen: PEN3[q] },
  ];
  const hi: Hi[] = [
    { s: segs[0], pen: PEN3[p] },
    { s: segs[1], pen: PEN3[q] },
  ];
  const nm: Record<Part3, string> = { u: '上の部分', l: '下の部分', w: '全体' };
  const said = miss === 'w' ? `${cl('u', kk.u)} と ${cl('l', kk.l)} を合わせた ${cl('w', kk.w)} が、全体にあたる` : `全体の $${kk.w}$ から $${kk[miss === 'u' ? 'l' : 'u']}$ をひいた $${kk[miss]}$ が、残りにあたる`;
  b.group({
    label: '使う比になおす',
    goal: miss === 'w' ? '全体にあたる比の数を求める' : '残りの部分にあたる比の数を求める',
    desc: '比の数も、線分と同じように、たしたりひいたりできる',
    quiz: choose(`$${a}:${c}$ のとき、${nm[miss] === '全体' ? '全体' : '残り'}にあたる数は？`, `$${kk[miss]}$`, [
      [`$${miss === 'w' ? Math.abs(kk.u - kk.l) : kk.w + kk[miss === 'u' ? 'l' : 'u']}$`, miss === 'w' ? '全体は、どちらの部分より大きいよ' : '全体から、一部をのぞいた残りだよ'],
      [`$${a * c}$`, 'かけるのではなく、線分をつなぐ・切り取ることを考えよう'],
      [`$${Math.max(a, c)}$`, '合わせた数か、のぞいた数かを、図で考えよう'],
    ]),
  });
  b.step(ctr(`#${PEN3[p]}{${segs[0]}}:#${PEN3[q]}{${segs[1]}}=${cl(p, nv(A))}:${cl(q, nv(B))}${a === A.n && A.d === 1 && c === B.n && B.d === 1 ? '' : `=${cl(p, a)}:${cl(q, c)}`}`), { label: '分かっている比', desc: `$${segs[0]}$ と $${segs[1]}$ の比を、いちばん簡単な整数の比にする`, fig: d.look({ hi, labs: rings }) });
  const old = seen.has('conv');
  seen.add('conv');
  b.step(ctr(`${cl(x, x === miss ? `(${mk})` : numOf(x, kk))}:${cl(y, y === miss ? `(${mk})` : numOf(y, kk))}=${cl(x, kk[x])}:${cl(y, kk[y])}`), {
    label: miss === 'w' ? '全体の比を出す' : '残りの比を出す',
    desc: said.replace(/#([abd])\{(\d+)\}/g, '#$1{$$$2$$}'),
    fig: d.look({ hi, labs: rings.map((r) => ({ ...r, hot: true })) }),
    ...(old
      ? {}
      : {
          why: {
            title: '比の数を、たしてもいいの？',
            rule: `比の $${a}:${c}$ は、同じ長さのめもりが**何個ずつあるか**を表す。だから、個数をたしたりひいたりできる。`,
            blocks: [{ lines: [ctr(`#a{${kk.u}}+#b{${kk.l}}=#d{${kk.w}}`)], note: `めもり $${kk.u}$ 個と $${kk.l}$ 個を合わせると、全体は $${kk.w}$ 個` }],
            warn: '本当の長さと、比の数をまぜてたさないように。',
          },
        }),
  });
  return [kk[x], kk[y]];
}

function propStep(b: Builder, d: Desk, v: Vals3, full: Vals3, m: Extract<Move, { k: 'prop' }>, ratio: [number, number] | null, letter: string, t: TwoLook, seen: Set<string>): Rat {
  const [p, q] = m.pair;
  const R: [T4, T4] = [p, q].map((x) => t4(m.dst[x]!, x === m.t ? null : v.get(m.dst[x]!)!, PEN3[x])) as [T4, T4];
  const why = t.why(m.dst, m.src, m.pair),
    desc = t.desc(m.dst, m.src, m.pair),
    look = t.look?.(m.dst, m.src, m.pair);
  const use = (w: Why | null): { why?: Why } => {
    if (!w || seen.has(w.title)) return {};
    seen.add(w.title);
    return { why: w };
  };
  if (ratio) {
    const L: [T4, T4] = [t4('', Q(ratio[0]), PEN3[p]), t4('', Q(ratio[1]), PEN3[q])];
    return prop(b, d, [R[0], R[1], L[0], L[1]], { x: letter, desc: desc, look, seen, ...use(why), quiz: null });
  }
  const L: [T4, T4] = [p, q].map((x) => t4(m.src[x]!, v.get(m.src[x]!)!, PEN3[x])) as [T4, T4];
  const names = [L[0].n, L[1].n, R[0].n, R[1].n] as const;
  const mx = (n: readonly string[]): string => `$${n[0]}:${n[1]}=${n[2]}:${n[3]}$`;
  /* まちがいの式が、この長さでは、たまたま正しいことがある。値を入れて確かめて、正しいものは除く */
  const val = (n: string): number | null => (full.has(n) ? qnum(full.get(n)!) : null);
  const wrong = (n: readonly string[]): boolean => {
    const a = n.map(val);
    return a.some((x) => x === null) || Math.abs(a[0]! * a[3]! - a[1]! * a[2]!) > 1e-9;
  };
  const ng = t
    .bad(m.dst, m.src, names)
    .filter((x) => wrong(x.slice(0, 4)))
    .map((x): [string, string] => [mx(x), x[4]]);
  const quiz: Quiz[] = choose(`$${letter}$ を求める式は、どれ？`, mx(names), ng);
  const other = m.dst.w && m.dst.u && m.dst.l ? null : full.get(m.src.l ?? '');
  /* DE:BC を AD:DB と比べてしまうまちがいの値 */
  const known = v.get(m.dst[m.known]!)!;
  const slip = t.slip && other && m.src.u && full.has(m.src.u) && m.pair[1] === 'w' ? (m.t === 'w' ? qdiv(qmul(known, other), full.get(m.src.u)!) : qdiv(qmul(known, full.get(m.src.u)!), other)) : null;
  return prop(b, d, [L[0], L[1], R[0], R[1]], {
    x: letter,
    desc,
    look,
    seen,
    ...use(why),
    quiz,
    bad: [slip ? [slip, `$${m.dst.u}$ と $${m.dst.w}$ は、三角形の1辺どうし。$${m.src.u}$ と比べるのは、どの長さかな？`] : null],
  });
}
