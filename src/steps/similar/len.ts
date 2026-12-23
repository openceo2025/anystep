/* 相似が分かったあと、比の式をつくって、長さを求めるところ。図形の相似比から、影の長さまで、どの問題でも、ここを通る。
 *
 *   対応する辺を見る → 相似比 → 比の式（数が、辺から飛んでくる）→ かけ算の式 → x を求める
 *   直線の上の「たす・ひく」（AB＝AD＋DB）が要るときは、前と後ろに足す。 */
import { choose, type Builder } from '../../kit/build.ts';
import { ctr, eq, left, type Line } from '../../kit/line.ts';
import type { Quiz, Why, WhyBlock } from '../../kit/theme.ts';
import type { Scene } from '../../figure/scene.ts';
import { names } from '../../kit/proof.ts';
import { key2, type Look, type SLab, type Tok, type Twin } from './fig.ts';
import { Q, less, low, nv, qadd, qdiv, qmul, qnum, qsub, rootMx, same, type Rat } from './num.ts';

export interface LenIn {
  /** 対応する順の、2つの図形 */
  pair: readonly [string, string];
  /** 一直線の3点（まん中が、間の点）。'ADB' なら AB＝AD＋DB */
  rel?: readonly string[];
  /** 分かっている長さ（辺 → 長さ） */
  known: Readonly<Record<string, Rat>>;
  unit?: string;
  twin: Twin;
  /** もとの図（重なった図のとき） */
  base?: { scene: (l: Look) => Scene; poly: (s: string) => ReturnType<Twin['A']['slice']> };
  /** はじめの図：'base' もとの図・'joined' 証明の終わりの、重なった図・'first' 2つめが回ったままの図・'even' もう向きがそろっている図 */
  from: 'base' | 'joined' | 'first' | 'even';
  /** 比の作り方。side は「となり合う辺の比」 */
  way?: 'pair' | 'side';
  /** 図の読み上げ */
  alt: string;
  /** 角の印（向きをそろえるとき、対応が分かるように） */
  angs?: Look['angs'];
}
/** root：答えに √ が残る。sq：2乗した数 */
type Out = { v: Rat; mx: string; root?: boolean; sq?: string };

/** 同じ辺の組の書き方。どちらもアルファベットの逆順なら、両方ひっくり返す（DA と BA → AD と AB）。交点 O は、はじめに書く（OB と OC） */
function twoName(a: string, b: string): [string, string] {
  const [p, q] = [names(a), names(b)];
  if (p[1] === 'O' && q[1] === 'O') return [p[1] + p[0], q[1] + q[0]];
  if (p[0] !== 'O' && p[0] > p[1] && q[0] > q[1]) return [p[1] + p[0], q[1] + q[0]];
  return [a, b];
}
export const sidePairs = (a: string, b: string): [string, string][] => {
  const [x, y] = [names(a), names(b)];
  return x.map((_, i) => twoName(x[i] + x[(i + 1) % x.length], y[i] + y[(i + 1) % y.length]));
};
const rt = (a: string, b: string): string => `${a}:${b}`;

/** 比の式 → かけ算の式の「なぜ？」 */
export function whyCross(a: string, b: string, c: string, d: string): Why {
  return {
    title: 'なぜ、かけ算の式にできるの？',
    rule: '比 $a:b$ の **比の値** は $[a/b]$。比が等しいとき、比の値も等しいので、**外側の積と内側の積は等しい**。',
    blocks: [
      { lines: [ctr(`#a{${a}}:#b{${b}}=#b{${c}}:#a{${d}}`)], note: '#a{青} が外側、#b{だいだい} が内側' },
      { lines: [eq(`[${a}/${b}]`, `[${c}/${d}]`), eq(`${a}×${d}`, `${b}×${c}`)], note: `上の式の両辺に $${b}×${d}$ をかけると、下の式になる` },
    ],
    warn: '外側は、いちばん左といちばん右。内側は、「＝」の両どなり。となりどうしをかけないように。',
  };
}
export function whyRatio(a: string, b: string, k: string): Why {
  return {
    title: '相似比って、何？',
    rule: '相似な図形の、**対応する辺の長さの比**。どの辺でくらべても、同じ比になる。',
    blocks: [{ text: `${`${a}:${b}` === k ? `$${k}$ は、これ以上簡単にならない。` : `$${a}:${b}$ を簡単にすると $${k}$。`}ほかの対応する辺も、ぜんぶ $${k}$ になっている。だから、1組の辺が分かれば、ほかの辺も分かる。` }],
    warn: '「1つめの図形：2つめの図形」の順を、とちゅうで変えないこと。',
  };
}

export class Len {
  readonly b: Builder;
  readonly o: LenIn;
  readonly K = new Map<string, Rat>();
  readonly S: [string, string][];
  /** 図が、いま、どうなっているか */
  private at: 'base' | 'twin' | 'row';
  private ratioDone = false;
  /** 比の式で求めた辺（きかれた長さが、辺の一部のときのために） */
  private target = '';
  readonly u: string;
  constructor(b: Builder, o: LenIn) {
    this.b = b;
    this.o = o;
    this.u = `'${o.unit ?? 'cm'}'`;
    for (const [s, v] of Object.entries(o.known)) this.K.set(key2(s), v);
    this.S = sidePairs(o.pair[0], o.pair[1]);
    this.at = o.from === 'base' || o.from === 'joined' ? 'base' : 'twin';
  }
  get(s: string): Rat | undefined {
    return this.K.get(key2(s));
  }
  /** 直線の上の「たす・ひく」で、辺 s を求める式。無ければ null */
  private byLine(s: string): { ex: string; num: string; v: Rat; use: string[] } | null {
    for (const r of this.o.rel ?? []) {
      const [x, y, z] = names(r),
        W = x + z,
        P = [x + y, y + z];
      if (key2(W) === key2(s)) {
        const [p, q] = P.map((t) => this.get(t));
        if (p && q) return { ex: `${ord(P[0])}+${ord(P[1])}`, num: `${nv(p)}+${nv(q)}`, v: qadd(p, q), use: P };
      }
      for (const i of [0, 1])
        if (key2(P[i]) === key2(s)) {
          const w = this.get(W),
            q = this.get(P[1 - i]);
          if (w && q) return { ex: `${ord(W)}-${ord(P[1 - i])}`, num: `${nv(w)}-${nv(q)}`, v: qsub(w, q), use: [W, P[1 - i]] };
        }
    }
    return null;
  }
  /** もとの図に、分かっている長さを書いたもの */
  base(hot: readonly SLab[] = [], skip: readonly string[] = []): Scene {
    const on = new Set([...hot.map((x) => key2(x.s)), ...skip.map(key2)]);
    const labs: SLab[] = [...Object.keys(this.o.known).filter((s) => !on.has(key2(s))).map((s) => ({ s, v: nv(this.get(s)!) })), ...hot];
    return this.o.base!.scene({ alt: this.o.alt, labs });
  }
  /** 図にある長さを、先に出しておく */
  derive(s: string, why?: string): Rat {
    const got = this.get(s);
    if (got) return got;
    const r = this.byLine(s);
    if (!r) throw new Error(`${s} が求められない`);
    this.K.set(key2(s), r.v);
    const n = ord(s);
    this.b.add([ctr(`#d{${n}}=${r.ex}=${r.num}=#d{${nv(r.v)}}`)], {
      label: `${n} を求める`,
      goal: `比をつくるのに要る、${n} を出しておく`,
      desc: why ?? `$${n}$ は、三角形の辺。でも、長さが書いていないので、$${r.ex}$ で求める`,
      fresh: true,
      ...(this.o.base ? { fig: this.base([{ s, v: nv(r.v), pen: 'd', hot: true }, ...r.use.map((x): SLab => ({ s: x, v: nv(this.get(x)!) }))]) } : {}),
      why: {
        title: `なぜ、先に ${n} を求めるの？`,
        rule: `比でくらべるのは、**三角形の辺ぜんたい**。$${n}$ は、三角形の1つの辺。`,
        blocks: [{ text: `図の線のとちゅうに点があると、書いてある長さが、辺の **一部** のことがある。三角形の頂点から頂点までの長さかどうかを、たしかめよう。` }],
        warn: '線の一部の長さを、そのまま比に使わないこと。',
      },
      quiz: choose(
        `$${n}$ の長さは？`,
        `$${nv(r.v)}${this.u}$`,
        [
          [`$${nv(this.get(r.use[0])!)}${this.u}$`, `それは $${ord(r.use[0])}$ の長さ。$${n}$ は、どこからどこまでかな？`],
          [`$${nv(this.get(r.use[1])!)}${this.u}$`, `それは $${ord(r.use[1])}$ の長さ。$${n}$ は、どこからどこまでかな？`],
          r.ex.includes('-') ? [`$${nv(qadd(this.get(r.use[0])!, this.get(r.use[1])!))}${this.u}$`, 'たすのかな、ひくのかな？ 図で見てみよう'] : [`$${nv(qmul(r.v, Q(2)))}${this.u}$`, '図で、たす2つの長さを見なおそう'],
        ],
      ),
    });
    this.at = 'base';
    return r.v;
  }
  private labs(i: number, j: number, x: string, hot: 'i' | 'j' | 'both' | 'none'): SLab[] {
    const mk = (k: number, pen: 'c' | 'd', h: boolean): SLab[] =>
      this.S[k].map((s): SLab => {
        const isX = key2(s) === key2(x);
        const v = this.get(s);
        return { s, v: isX ? '#e{x}' : v ? nv(v) : '', pen, hot: h };
      });
    const rest = this.S.flatMap((p, k) => (k === i || k === j ? [] : p.map((s): SLab => ({ s, v: this.get(s) ? nv(this.get(s)!) : '', o: 0.5 })))).filter((l) => l.v);
    return [...rest, ...mk(i, 'c', hot === 'i' || hot === 'both'), ...mk(j, 'd', hot === 'j' || hot === 'both')];
  }
  private look(labs: readonly SLab[]): Look {
    return { alt: this.o.alt, labs, angs: this.o.angs };
  }
  /** 取り出してならべる動き（もとの図・回っている図から） */
  private enter(l: Look): { fig: Scene; tween?: (t: number) => Scene; ms?: number } {
    const { twin, base, from, pair } = this.o;
    const fig = twin.even(l);
    if (this.at === 'base' && from !== 'joined' && base) return { fig, tween: twin.pull(base.scene({ alt: this.o.alt, labs: Object.keys(this.o.known).map((s) => ({ s, v: nv(this.get(s)!) })) }), base.poly(pair[0]), base.poly(pair[1]), l), ms: 2200 };
    if (this.at === 'twin' && from === 'first' && !this.ratioDone) return { fig, tween: twin.align(l), ms: 1900 };
    return { fig };
  }
  /** 長さ ask を求める。x を求める手をぜんぶ足して、答えを返す */
  solve(ask: string): Out {
    const { S } = this;
    const x = ord(ask);
    const has = (k: number, s: string): boolean => S[k].some((q) => key2(q) === key2(s));
    const idx = S.map((_, i) => i);
    /* 求める長さが三角形の辺でないとき：直線の上で、三角形の辺とのつながりを見る */
    let target = x,
      post: { ex: (v: string) => string; f: (v: Rat) => Rat; other: string; whole: string } | null = null;
    if (!idx.some((i) => has(i, x))) {
      for (const r of this.o.rel ?? []) {
        const [p, q, z] = names(r),
          W = p + z,
          parts = [p + q, q + z];
        const i = parts.findIndex((s) => key2(s) === key2(x));
        if (i >= 0) {
          const o = parts[1 - i];
          if (this.get(o) && idx.some((k) => has(k, W))) [target, post] = [ord(W), { ex: (v) => `${v}-${nv(this.get(o)!)}`, f: (v) => qsub(v, this.get(o)!), other: o, whole: W }];
          else if (this.get(W) && idx.some((k) => has(k, o))) [target, post] = [ord(o), { ex: (v) => `${nv(this.get(W)!)}-${v}`, f: (v) => qsub(this.get(W)!, v), other: o, whole: W }];
        } else if (key2(W) === key2(x)) {
          const j = parts.findIndex((s) => this.get(s) && idx.some((k) => has(k, parts[1 - parts.indexOf(s)])));
          if (j >= 0) [target, post] = [ord(parts[1 - j]), { ex: (v) => `${v}+${nv(this.get(parts[j])!)}`, f: (v) => qadd(v, this.get(parts[j])!), other: parts[j], whole: W }];
        }
        if (post) break;
      }
      if (!post) throw new Error(`${ask} が三角形の辺につながらない`);
    }
    const can = (s: string): boolean => !!this.get(s) || !!this.byLine(s);
    /* 2辺とも分かる組（比になる組）と、求める辺が入っている組 */
    const js = idx.filter((k) => has(k, target));
    const full = idx.filter((k) => S[k].every(can));
    const j = js.find((k) => S[k].some((s) => key2(s) !== key2(target) && can(s)));
    /* 線のたし算をしなくてよい組を先に */
    const i = full.sort((p, q) => S[p].filter((s) => !this.get(s)).length - S[q].filter((s) => !this.get(s)).length)[0];
    let v: Out;
    if (i !== undefined && j !== undefined && i !== j) {
      for (const s of [...S[i], ...S[j]]) if (key2(s) !== key2(target)) this.derive(s);
      v = this.o.way === 'side' && S[i].length ? this.side(i, j, target) : this.line(i, j, target);
    } else if (i !== undefined && js.length && this.o.rel?.some((r) => names(r).length === 3 && this.get(names(r)[0] + names(r)[2]) && S[js[0]].every((q) => r.includes(names(q)[0]) && r.includes(names(q)[1])))) {
      const r = this.o.rel!.find((z) => S[js[0]].every((q) => z.includes(names(q)[0]) && z.includes(names(q)[1])))!;
      v = this.split(i, js[0], target, names(r)[0] + names(r)[2]);
    } else if (js.length === 2) {
      for (const k of js) for (const s of S[k]) if (key2(s) !== key2(target)) this.derive(s);
      v = this.square(js[0], js[1], target);
    } else throw new Error(`${ask} を求める組が無い`);
    this.K.set(key2(target), v.v);
    this.target = target;
    if (post && !v.root) {
      const w = post.f(v.v);
      this.K.set(key2(x), w);
      this.b.add([ctr(`#e{${x}}=${key2(post.whole) === key2(x) ? `${ord(target)}+${ord(post.other)}` : key2(post.whole) === key2(target) ? `${target}-${ord(post.other)}` : `${ord(post.whole)}-${target}`}=${post.ex(nv(v.v))}=#e{${nv(w)}}`)], {
        label: `${x} を求める`,
        goal: `${target} から、求めたい ${x} を出す`,
        desc: `比の式で出たのは $${target}$。求めたいのは $${x}$ なので、もう1つ計算する`,
        fresh: true,
        fig: this.base([{ s: target, v: nv(v.v) }, { s: x, v: nv(w), pen: 'e', hot: true }]),
        quiz: choose(`$${x}$ の長さは？`, `$${nv(w)}${this.u}$`, [[`$${nv(v.v)}${this.u}$`, `それは $${target}$ の長さ。求めたいのは $${x}$ だよ`], [`$${nv(qadd(w, Q(1)))}${this.u}$`, '計算を、もう一度たしかめよう'], [`$${nv(qmul(w, Q(2)))}${this.u}$`, '図で、どこの長さかをたしかめよう']]),
        why: {
          title: '答えは、どこの長さ？',
          rule: '比の式の $x$ は、**三角形の辺ぜんたい**。問題できかれている長さと、同じとはかぎらない。',
          blocks: [{ fig: this.base([{ s: target, v: nv(v.v), pen: 'd' }]), note: `$${target}$ が $${nv(v.v)}${this.u}$。ここから、$${x}$ の分を考える` }],
          warn: '計算が終わったら、問題文を読みなおして、きかれている長さを答える。',
        },
      });
      this.at = 'base';
      return { v: w, mx: nv(w) };
    }
    return v;
  }

  /** 対応する辺を見る → 相似比（はじめの1回だけ）。i は長さが分かる組、j は求める辺の組 */
  private opening(i: number, j: number, ask: string): void {
    if (this.ratioDone) return;
    const { b, S } = this;
    const { twin, pair } = this.o;
    const [p1, p2] = S[i],
      [q1, q2] = S[j];
    const [a, c] = [this.get(p1)!, this.get(p2)!];
    const xFirst = key2(q1) === key2(ask);
    const w = this.get(xFirst ? q2 : q1) ?? c;
    const [m, n] = low(a, c);
    const M = this.look(this.labs(i, j, ask, 'both'));
    const others = S.filter((_, k) => k !== j).map((s) => (xFirst ? s[1] : s[0]));
    b.add([left(`#c{${p1}}と#c{${p2}}`), left(`#d{${q1}}と#d{${q2}}`)], {
      label: '対応する辺を見る',
      goal: '向きをそろえて、対応する辺を見つける',
      desc: `$${tn(pair[0])}$ と $${tn(pair[1])}$ の向きをそろえた。同じ場所にある辺が、対応する辺`,
      fresh: true,
      ...this.enter(M),
      quiz: choose(`辺 $${xFirst ? q2 : q1}$ に対応する辺は？`, `$${xFirst ? q1 : q2}$`, others.filter((s) => key2(s) !== key2(xFirst ? q1 : q2)).map((s): [string, string] => [`$${s}$`, '頂点の対応を、1つずつたしかめよう。2つの頂点とも、対応しているかな？'])),
      why: {
        title: '対応する辺は、どう見つけるの？',
        rule: '相似の式は、**対応する順** に書いてある。同じ順番の文字を見くらべれば、図を見なくても分かる。',
        blocks: [{ lines: [ctr(`#a{${tn(pair[0])}}∽#b{${tn(pair[1])}}`)], note: `${names(pair[0]).map((x, k) => `$${x}$ と $${names(pair[1])[k]}$`).join('、')} が対応する。だから、$${q1}$ には $${q2}$` }, { fig: twin.even(M), note: '図では、向きをそろえると、同じ場所に来る' }],
        warn: '図の向きにだまされないこと。回っていたり、裏返っていたりする。',
      },
    });
    const lbl = `${m}:${n}`;
    const plainR = nv(a) === String(m) && nv(c) === String(n);
    b.add([ctr(`#c{${p1}}:#c{${p2}}=${nv(a)}:${nv(c)}${plainR ? '' : `=${lbl}`}`)], {
      label: '相似比を求める',
      goal: '2つとも長さが分かる組で、比をつくる',
      desc: plainR ? `$${p1}$ と $${p2}$ は、どちらも長さが分かっている。相似比は $${lbl}$` : `$${p1}$ と $${p2}$ は、どちらも長さが分かっている。いちばん簡単な整数の比になおすと $${lbl}$`,
      fresh: true,
      fig: twin.even(this.look(this.labs(i, j, ask, 'i'))),
      why: whyRatio(nv(a), nv(c), lbl),
      quiz: choose(`$${tn(pair[0])}$ と $${tn(pair[1])}$ の相似比は？`, `$${lbl}$`, [
        m !== n && [`$${n}:${m}$`, `比の順が逆だよ。$${names(pair[0]).join('')}$ のほうを、先に書こう`],
        ...this.partRatio(p1, p2, a, c),
        [`$${rt(...lowS(a, w))}$`, '対応する辺どうしで、比をつくれているかな？'],
        [`$${m + 1}:${n + 1}$`, '同じ数を たすと、比は変わってしまうよ。かけるか、わるかで考えよう'],
        [`$${m}:${m + n}$`, '線の一部の長さを使っていないかな？'],
      ]),
    });
    this.ratioDone = true;
  }
  /** 多いまちがい：重なった三角形で、AD:AB ではなく、線の一部どうし AD:DB を比にする */
  private partRatio(p1: string, p2: string, a: Rat, c: Rat): [string, string][] {
    const [big, small] = less(a, c) ? [p2, p1] : [p1, p2];
    /* 長いほうが線ぜんたい（ADB の AB）で、短いほうがその一部（AD）のときだけ */
    const hit = (this.o.rel ?? []).some((r) => {
      const [x, y, z] = names(r);
      return key2(big) === key2(x + z) && [key2(x + y), key2(y + z)].includes(key2(small));
    });
    if (!hit || same(a, c)) return [];
    const [m, n] = less(a, c) ? low(a, qsub(c, a)) : low(qsub(a, c), c);
    return [[`$${m}:${n}$`, `$${ord(big)}$ の一部だけを使っていないかな？ くらべるのは、三角形の辺ぜんたいだよ`]];
  }
  /** 全体が分かっていて、2つに分けた1つ分を求める形：OA:OC＝2:3、AC＝10 → OA */
  private split(i: number, j: number, ask: string, whole: string): Out {
    const { b, S } = this;
    this.opening(i, j, ask);
    this.at = 'base';
    const [q1, q2] = S[j],
      first = key2(q1) === key2(ask),
      o = ord(first ? q2 : q1);
    const [m, n] = low(this.get(S[i][0])!, this.get(S[i][1])!),
      k = first ? m : n,
      W = this.get(whole)!,
      v = qdiv(qmul(W, Q(k)), Q(m + n));
    this.K.set(key2(ask), v);
    this.K.set(key2(o), qsub(W, v));
    const fig = (t: string): Scene => this.o.base!.scene({ alt: this.o.alt, labs: [{ s: whole, v: nv(W) }, { s: ask, v: t, pen: 'e', hot: true }, { s: o, v: '', pen: 'd' }] });
    b.add([ctr(`#e{${ask}}:#d{${o}}=${k}:${first ? n : m}`)], {
      label: '同じ比で結ぶ',
      goal: '求める線も、同じ比で分けられていることを使う',
      desc: `$${ord(whole)}$ は、点 $O$ で $${m}:${n}$ に分けられている`,
      fresh: true,
      fig: fig(`${k}`),
      why: whyRatio(nv(this.get(S[i][0])!), nv(this.get(S[i][1])!), `${m}:${n}`),
      quiz: choose(`$${ask}$ は、$${ord(whole)}$ ぜんたいの何分のいくつ？`, `$[${k}/${m + n}]$`, [
        [`$[${m}/${n}]$`, `それは、2つに分けたものどうしの比。ぜんたいは、いくつ分かな？`],
        [`$[${m + n - k}/${m + n}]$`, `それは、$${o}$ のほうだよ`],
        ['$[1/2]$', 'まん中で分かれているかな？ 相似比を見よう'],
      ], undefined, (p, q) => p === q || (p.includes('1/2') && 2 * k === m + n)),
    });
    b.add([ctr(`#e{${ask}}=${nv(W)}×[${k}/${m + n}]=#e{${nv(v)}}`)], {
      label: 'x を求める',
      goal: 'ぜんたいの長さから、1つ分を出す',
      desc: `ぜんたいを $${m}+${n}=${m + n}$ ${m + n < 10 ? 'つ' : '個'}に分けた、$${k}$ ${k < 10 ? 'つ' : '個'}分`,
      fresh: true,
      fig: fig(nv(v)),
      quiz: choose(`$${ask}$ の長さは？`, `$${nv(v)}${this.u}$`, [
        [`$${nv(qsub(W, v))}${this.u}$`, `それは、$${o}$ の長さだよ`],
        [`$${nv(qdiv(qmul(W, Q(m)), Q(n)))}${this.u}$`, `$${ord(whole)}$ は、2つ合わせた長さだよ`],
        [`$${nv(qdiv(W, Q(2)))}${this.u}$`, 'まん中で分かれているかな？'],
      ]),
      why: { title: 'なぜ、分数をかけるの？', rule: `ぜんたいを $${m + n}$ 等分した長さが、比の1つ分になる。`, blocks: [{ lines: [ctr(`${nv(W)}÷${m + n}×${k}=${nv(v)}`)], note: '1つ分を出してから、いくつ分かをかけるのと同じ' }], warn: `比 $${m}:${n}$ の $${m}$ や $${n}$ は、ぜんたいに対する割合ではない。` },
    });
    return { v, mx: nv(v) };
  }

  /** ふつうの形：a:b＝c:d */
  private line(i: number, j: number, ask: string): Out {
    const { b, S } = this;
    const { twin, pair } = this.o;
    const [p1, p2] = S[i],
      [q1, q2] = S[j];
    const [a, c] = [this.get(p1)!, this.get(p2)!];
    const xFirst = key2(q1) === key2(ask);
    const w = this.get(xFirst ? q2 : q1)!;
    const [m, n] = low(a, c);
    this.opening(i, j, ask);
    this.at = 'twin';
    const cc = xFirst ? '#e{x}' : `#d{${nv(w)}}`,
      dd = xFirst ? `#d{${nv(w)}}` : '#e{x}';
    const row: Tok[] = [{ v: String(m), pen: 'c' }, { v: ':' }, { v: String(n), pen: 'c' }, { v: '=' }, { v: xFirst ? 'x' : nv(w), pen: xFirst ? 'e' : 'd', s: q1 }, { v: ':' }, { v: xFirst ? nv(w) : 'x', pen: xFirst ? 'd' : 'e', s: q2 }];
    const L2 = this.look(this.labs(i, j, ask, 'j'));
    b.group({
      label: '比の式をつくる',
      goal: '求める辺の組も、同じ比になることを使う',
      desc: `$${q1}:${q2}$ も、相似比 $${m}:${n}$ と同じ。分からない長さを $x$ とおく`,
      quiz: choose('$x$ を求める式は、どれ？', `$${m}:${n}=${xFirst ? 'x' : nv(w)}:${xFirst ? nv(w) : 'x'}$`, [
        m !== n && [`$${m}:${n}=${xFirst ? nv(w) : 'x'}:${xFirst ? 'x' : nv(w)}$`, `比の順が、左と右でそろっているかな？ $${tn(pair[0])}$ のほうを先に書こう`],
        xFirst && [`$${m}:${nv(w)}=${n}:x$`, `$x$ は $${tn(pair[0])}$ の辺だよ。どの数と組になるかな？`],
        [`$${m}:${m + n}=${xFirst ? 'x' : nv(w)}:${xFirst ? nv(w) : 'x'}$`, '相似比を、そのまま使おう'],
      ]),
    });
    b.step([ctr(`#d{${q1}}:#d{${q2}}=#c{${p1}}:#c{${p2}}`)], {
      label: '同じ比で結ぶ',
      desc: `$${q1}$ と $${q2}$ も対応する辺だから、比は同じになる`,
      fresh: true,
      fig: twin.even(this.look(this.labs(i, j, ask, 'both'))),
    });
    b.step([ctr(`#c{${m}}:#c{${n}}=${cc}:${dd}`)], {
      label: '数を入れる',
      desc: `辺の長さを、式に入れる。求める $${ask}$ は $x$ とおく`,
      ...twin.fly(L2, row),
      why: this.whyTwo(i, j, ask, m, n),
      fresh: true,
    });
    const v = this.cross(Q(m), Q(n), w, xFirst, { fig: twin.withRow(this.look(this.labs(i, j, ask, 'none')), row), fin: (r) => this.lastFig(i, j, ask, r) });
    return { v, mx: nv(v) };
  }
  /** となり合う辺の比で：AB:BC＝DE:EF */
  private side(i: number, j: number, ask: string): Out {
    const { b, S } = this;
    const { twin, pair } = this.o;
    const [p1, p2] = S[i],
      [q1, q2] = S[j];
    const xFirst = key2(q1) === key2(ask);
    /* 2つとも分かる図形を、左に書く */
    const [k1, k2, u1, u2, f0, f1] = xFirst ? [p2, q2, p1, q1, pair[1], pair[0]] : [p1, q1, p2, q2, pair[0], pair[1]];
    const [a, c, w] = [this.get(k1)!, this.get(k2)!, this.get(u1)!];
    const [m, n] = low(a, c);
    const M = this.look(this.labs(i, j, ask, 'both'));
    b.add([left(`#c{${p1}}と#c{${p2}}`), left(`#d{${q1}}と#d{${q2}}`)], {
      label: '対応する辺を見る',
      goal: '向きをそろえて、対応する辺を見つける',
      desc: `$△${pair[0]}$ と $△${pair[1]}$ の向きをそろえた。同じ場所にある辺が、対応する辺`,
      fresh: true,
      ...this.enter(M),
      quiz: choose(`辺 $${q1}$ に対応する辺は？`, `$${q2}$`, S.filter((_, k) => k !== j).map((s): [string, string] => [`$${s[1]}$`, '頂点の対応を、1つずつたしかめよう'])),
      why: { title: '対応する辺は、どう見つけるの？', rule: '相似の式は、**対応する順** に書いてある。同じ順番の文字を見くらべる。', blocks: [{ lines: [ctr(`#a{△${pair[0]}}∽#b{△${pair[1]}}`)], note: `${names(pair[0]).map((x, k) => `$${x}$ と $${names(pair[1])[k]}$`).join('、')} が対応する` }], warn: '図の向きにだまされないこと。回っていたり、裏返っていたりする。' },
    });
    this.ratioDone = true;
    const small = nv(a) === String(m) && nv(c) === String(n);
    b.add([ctr(`#c{${k1}}:#d{${k2}}=${nv(a)}:${nv(c)}${small ? '' : `=${m}:${n}`}`)], {
      label: 'となりの辺とくらべる',
      goal: '1つの三角形の中で、2つの辺の比をつくる',
      desc: `$△${f0}$ は、$${k1}$ と $${k2}$ の両方が分かっている。その比は $${m}:${n}$`,
      fresh: true,
      fig: twin.even(M),
      why: {
        title: 'となりの辺とくらべても、いいの？',
        rule: '相似な図形は、どの辺も **同じ倍率** でのびる。だから、となり合う2つの辺の比も変わらない。',
        blocks: [{ lines: [ctr(`${k1}:${k2}=${u1}:${u2}`)], note: '2つの三角形で、同じ場所にある辺の比は等しい' }, { text: `たとえば、2倍に大きくすると、$${k1}$ も $${k2}$ も2倍になる。だから、$${k1}:${k2}$ は $${m}:${n}$ のまま。` }],
        warn: '左が「1つの三角形の中の比」なら、右も「もう1つの三角形の中の比」にそろえる。',
      },
      quiz: choose(`$${k1}:${k2}$ を、いちばん簡単な整数の比になおすと？`, `$${m}:${n}$`, [m !== n && [`$${n}:${m}$`, `$${k1}$ のほうを、先に書こう`], [`$${rt(...lowS(a, w))}$`, `$${u1}$ は、もう1つの三角形の辺だよ`], [`$${m + 1}:${n + 1}$`, '同じ数を たすと、比は変わってしまうよ。かけるか、わるかで考えよう']]),
    });
    const row: Tok[] = [{ v: String(m), pen: 'c' }, { v: ':' }, { v: String(n), pen: 'd' }, { v: '=' }, { v: nv(w), pen: 'c', s: u1 }, { v: ':' }, { v: 'x', pen: 'e', s: u2 }];
    b.group({
      label: '比の式をつくる',
      goal: 'もう1つの三角形も、同じ比になることを使う',
      desc: `$${u1}:${u2}$ も $${m}:${n}$ になる。分からない長さを $x$ とおく`,
      quiz: choose('$x$ を求める式は、どれ？', `$${m}:${n}=${nv(w)}:x$`, [
        m !== n && [`$${m}:${n}=x:${nv(w)}$`, `$${k1}$ に対応するのは、どちらかな？ 同じ順にそろえよう`],
        !same(a, w) && [`$${nv(a)}:${nv(w)}=x:${nv(c)}$`, '対応する辺どうしが、同じ順にならんでいるかな？'],
        [`$${m}:${m + n}=${nv(w)}:x$`, `$${k1}:${k2}$ を、そのまま使おう`],
      ]),
    });
    b.step([ctr(`#c{${u1}}:#d{${u2}}=#c{${k1}}:#d{${k2}}`)], { label: '同じ比で結ぶ', desc: `$△${f1}$ でも、同じ場所の2つの辺の比は同じになる`, fresh: true, fig: twin.even(this.look(this.labs(i, j, ask, 'both'))) });
    b.step([ctr(`#c{${m}}:#d{${n}}=#c{${nv(w)}}:#e{x}`)], { label: '数を入れる', desc: `求める $${ask}$ を $x$ とおく`, fresh: true, ...twin.fly(this.look(this.labs(i, j, ask, 'both')), row), why: this.whyTwo(i, j, ask, ...low(this.get(p1)!, this.get(p2)!)) });
    const v = this.cross(Q(m), Q(n), w, false, { fig: twin.withRow(this.look(this.labs(i, j, ask, 'none')), row), fin: (r) => this.lastFig(i, j, ask, r) });
    return { v, mx: nv(v) };
  }
  /** 答えが出たときの図 */
  private lastFig(i: number, j: number, ask: string, v: Rat): Scene {
    return this.o.twin.even(this.look(this.labs(i, j, '', 'none').map((l) => (key2(l.s) === key2(ask) ? { ...l, v: nv(v), pen: 'e' as const, hot: true } : l))));
  }

  /** a:b＝w:x（xFirst なら a:b＝x:w）をといて、x を返す。3つの手を足す */
  cross(a: Rat, bb: Rat, w: Rat, xFirst: boolean, o: { fig?: Scene; fin?: (v: Rat) => Scene } = {}): Rat {
    const { b } = this;
    /* x についている数（外側か内側）と、もう1つの積 */
    const k = xFirst ? bb : a,
      other = xFirst ? a : bb,
      prod = qmul(other, w),
      v = qdiv(prod, k);
    const [A, B, W] = [nv(a), nv(bb), nv(w)];
    const L = `#a{${nv(k)}}×#e{x}`,
      R = `#b{${nv(other)}}×#b{${W}}`;
    b.add([xFirst ? eq(`#b{${B}}×#e{x}`, `#a{${A}}×#a{${W}}`) : eq(L.replace('#e{x}', '#e{x}'), R)], {
      label: 'かけ算の式にする',
      goal: '比の式を、ふつうの方程式になおす',
      desc: xFirst ? `内側の積 $${B}×x$ と、外側の積 $${A}×${W}$ は等しい` : `外側の積 $${A}×x$ と、内側の積 $${B}×${W}$ は等しい`,
      fresh: true,
      ...(o.fig ? { fig: o.fig } : {}),
      why: whyCross(A, B, xFirst ? 'x' : W, xFirst ? W : 'x'),
      quiz: choose('かけ算の式にすると？', `$${nv(k)}×x=${nv(other)}×${W}$`, [
        [`$${nv(other)}×x=${nv(k)}×${W}$`, 'どの2つが外側で、どの2つが内側かな？'],
        [`$${W}×x=${nv(k)}×${nv(other)}$`, '外側どうし、内側どうしをかけよう'],
        /* たし算でも、たまたま同じ答えになる数のときは、まちがいの候補に入れない */
        !same(qsub(qadd(other, w), k), v) && [`$x+${nv(k)}=${nv(other)}+${W}$`, '比の式では、たし算ではなく、かけ算を使うよ'],
      ], undefined, (p, q) => sameEq(p, q, qnum(v))),
    });
    this.divide(k, prod, v, o.fin?.(v));
    return v;
  }
  /** kx＝prod → x＝v */
  divide(k: Rat, prod: Rat, v: Rat, fig?: Scene): void {
    const f = fig ? { fig } : {};
    const { b } = this;
    const one = same(k, Q(1));
    b.group({
      label: 'x を求める',
      goal: '方程式を解いて、x の長さを出す',
      desc: one ? `$x=${nv(v)}$` : `両辺を $${nv(k)}$ でわって、$x=${nv(v)}$`,
      quiz: choose('$x$ の値は？', `$${nv(v)}$`, [
        [`$${nv(prod)}$`, `$x$ の前についている数で、わったかな？`],
        [`$${nv(qmul(prod, k))}$`, 'かけるのかな、わるのかな？'],
        [`$${nv(qdiv(k, prod))}$`, 'わる数と、わられる数が、逆になっていないかな？'],
        [`$${nv(qadd(v, Q(1)))}$`, '計算を、もう一度たしかめよう'],
      ]),
    });
    if (one) {
      b.step([eq('&x@px{x}', `&c@pn{${nv(v)}}`)], { label: 'かけ算をする', desc: `$x$ についている数は 1 なので、これで求まった`, ...f });
      return;
    }
    b.step([eq(`&x@px{${nv(k)}x}`, `&c@pn{${nv(prod)}}`)], { label: 'かけ算をする', desc: '左の辺も右の辺も、かけ算をまとめる' });
    b.step([eq('&x@px{x}', `&c@pn{${nv(v)}}`)], { label: `両辺を${plainN(k)}でわる`, desc: `両辺を $${nv(k)}$ でわると、$x$ だけが残る`, badge: `÷${plainN(k)}`, ...f });
  }
  /** x が2回出てくる形：a:x＝x:b → x²＝ab */
  private square(i: number, j: number, ask: string): Out {
    const { b, S } = this;
    const { twin } = this.o;
    const isX = (s: string): boolean => key2(s) === key2(ask);
    const val = (s: string): string => (isX(s) ? 'x' : nv(this.get(s)!));
    const [p1, p2] = S[i],
      [q1, q2] = S[j];
    const ks = [p1, p2, q1, q2].filter((s) => !isX(s)).map((s) => this.get(s)!);
    const prod = qmul(ks[0], ks[1]);
    const pen = (s: string, c: string): string => (isX(s) ? `#e{x}` : `#${c}{${val(s)}}`);
    const M = this.look([i, j].flatMap((k, t) => S[k].map((s): SLab => ({ s, v: isX(s) ? '#e{x}' : val(s), pen: t ? 'd' : 'c', hot: true }))));
    b.add([left(`#c{${p1}}と#c{${p2}}`), left(`#d{${q1}}と#d{${q2}}`)], {
      label: '対応する辺を見る',
      goal: '取り出して、対応する辺を見つける',
      desc: `取り出してならべると、$${ord(ask)}$ が **どちらの三角形にも** 入っている`,
      fresh: true,
      ...this.enter(M),
      quiz: choose(`$${p1}$ と $${p2}$ のほかに、$${ord(ask)}$ が入っている対応する辺の組は？`, `$${q1}$ と $${q2}$`, S.filter((_, k) => k !== i && k !== j).map((s): [string, string] => [`$${s[0]}$ と $${s[1]}$`, `その組に、$${ord(ask)}$ は入っているかな？`]).concat([[`$${p1 === q2 ? S.find((_, k) => k !== i && k !== j)![0] : p1}$ と $${q1}$`, 'それは、同じ三角形の2つの辺だよ']])),
      why: { title: '同じ辺が、2回出てくるの？', rule: `重なった図では、1本の辺が **2つの三角形の辺** になっている。でも、対応する相手はちがう。`, blocks: [{ fig: twin.even(M), note: `$${ord(ask)}$ は、左では $${isX(p1) ? p2 : p1}$ と、右では $${isX(q1) ? q2 : q1}$ と組になる` }], warn: '重なったまま考えずに、三角形を2つかきなおすと、まちがえにくい。' },
    });
    this.ratioDone = true;
    const row: Tok[] = [
      { v: val(p1), pen: isX(p1) ? 'e' : 'c', s: p1 },
      { v: ':' },
      { v: val(p2), pen: isX(p2) ? 'e' : 'c', s: p2 },
      { v: '=' },
      { v: val(q1), pen: isX(q1) ? 'e' : 'd', s: q1 },
      { v: ':' },
      { v: val(q2), pen: isX(q2) ? 'e' : 'd', s: q2 },
    ];
    b.group({
      label: '比の式をつくる',
      goal: '対応する辺の比が等しいことを使う',
      desc: `求める $${ord(ask)}$ を $x$ とおくと、$x$ が2回出てくる式になる`,
      quiz: choose('$x$ を求める式は、どれ？', `$${val(p1)}:${val(p2)}=${val(q1)}:${val(q2)}$`, [
        [`$${val(p1)}:${val(p2)}=${val(q2)}:${val(q1)}$`, '比の順が、左と右でそろっているかな？'],
        [`$${nv(ks[0])}:${nv(ks[1])}=x:${nv(qadd(ks[0], ks[1]))}$`, '対応する辺どうしで、比をつくろう'],
      ]),
    });
    b.step([ctr(`#c{${p1}}:#c{${p2}}=#d{${q1}}:#d{${q2}}`)], { label: '同じ比で結ぶ', desc: '対応する辺の比は、どれも等しい', fresh: true, fig: twin.even(M) });
    b.step([ctr(`${pen(p1, 'c')}:${pen(p2, 'c')}=${pen(q1, 'd')}:${pen(q2, 'd')}`)], {
      label: '数を入れる',
      desc: `求める $${ord(ask)}$ を $x$ とおく`,
      ...twin.fly(M, row),
      fresh: true,
      why: { title: 'x が2回出てきて、いいの？', rule: `どちらも同じ $${ord(ask)}$ の長さだから、**同じ文字** $x$ で書く。`, blocks: [{ lines: [ctr(`${p1}:${p2}=${q1}:${q2}`)], note: `$${ord(ask)}$ の場所が、2つある` }], warn: 'べつの長さだと思って、$x$ と $y$ にしないこと。' },
    });
    const outerX = isX(p1) || isX(q2); /* x が外側と内側に1つずつ */
    b.add([eq('#e{x}×#e{x}', `${nv(ks[0])}×${nv(ks[1])}`)], {
      label: 'かけ算の式にする',
      goal: '比の式を、x² の式になおす',
      desc: outerX === (isX(p2) || isX(q1)) ? '外側の積と、内側の積は等しい' : `$x$ どうしが組になって、$x×x$ ができる`,
      fresh: true,
      fig: twin.withRow(this.look(M.labs!.map((l) => ({ ...l, hot: false }))), row),
      why: whyCross(val(p1), val(p2), val(q1), val(q2)),
      quiz: choose('かけ算の式にすると？', `$x^2=${nv(ks[0])}×${nv(ks[1])}$`, [[`$2x=${nv(ks[0])}×${nv(ks[1])}$`, '$x×x$ は、$2x$ ではないよ'], [`$x^2=${nv(ks[0])}+${nv(ks[1])}$`, 'たし算かな、かけ算かな？'], [`$${nv(ks[0])}x=${nv(ks[1])}x$`, '外側どうし、内側どうしをかけよう']]),
    });
    const N = prod.n; /* 整数だけを受けつける */
    const r = rootMx(N),
      sq = !r.includes('√');
    b.group({
      label: 'x を求める',
      goal: '2乗して、その数になる長さをさがす',
      desc: `$x$ は長さだから、正の数。$x=${r}$`,
      quiz: choose('$x$ の値は？', `$${r}$`, [
        [`$${nv(qdiv(prod, Q(2)))}$`, `2でわるのではなく、**2乗して** $${N}$ になる数をさがそう`],
        [sq ? `$±${r}$` : `$${N}$`, sq ? '$x$ は長さだよ。負の数になるかな？' : '$x^2$ の値だよ。$x$ は、どんな数かな？'],
        [`$${N}$`, '$x^2$ の値だよ。$x$ は、どんな数かな？'],
      ]),
    });
    b.step([eq('&x@px{x^2}', `&c@pn{${N}}`)], { label: 'かけ算をする', desc: `$${nv(ks[0])}×${nv(ks[1])}=${N}$` });
    const fin = twin.even(this.look(M.labs!.map((l) => ({ ...l, hot: isX(l.s), v: isX(l.s) ? r : l.v, pen: isX(l.s) ? 'e' : l.pen }))));
    b.step([eq('&x@px{x}', `&c@pn{${r}}`)], {
      label: '正の平方根をとる',
      fig: fin,
      desc: `2乗して $${N}$ になる数は $±${sq ? r : `√{${N}}`}$。長さは正だから $${sq || r === `√{${N}}` ? r : `√{${N}}=${r}`}$`,
      why: { title: 'なぜ、負の数は答えにしないの？', rule: '$x$ は **辺の長さ**。長さは、0 より大きい数だけ。', blocks: [{ lines: [eq('x^2', `${N}`), eq('x', `±${sq ? r : `√{${N}}`}`)], note: '方程式の解は2つ。でも、長さに使えるのは正のほうだけ' }], warn: '計算が終わったら、「問題に合う答えか」をたしかめる。' },
    });
    /* √ が残るときは、だいたいの値で図のかわりにする */
    return { v: sq ? Q(Number(r)) : Q(Math.round(Math.sqrt(N) * 1e4), 1e4), mx: r, root: !sq, sq: `${N}` };
  }

  /** 比の式は、2通り作れる。どちらでも同じ答えになる */
  private whyTwo(i: number, j: number, ask: string, m: number, n: number): Why {
    const [p1, p2] = this.S[i],
      [q1, q2] = this.S[j];
    const x1 = key2(q1) === key2(ask);
    const val = (s: string): string => (key2(s) === key2(ask) ? 'x' : nv(this.get(s)!));
    const w = this.get(x1 ? q2 : q1)!;
    const v = x1 ? qdiv(qmul(Q(m), w), Q(n)) : qdiv(qmul(Q(n), w), Q(m));
    /* 重なった図で同じ辺が2回出てくると、2通りの式が同じ形になる */
    if (key2(p2) === key2(q1)) return { title: 'なぜ、この2つの比は等しいの？', rule: '相似な図形は、どの辺も **同じ倍率** になっている。だから、対応する辺の比は、ぜんぶ同じ。', blocks: [{ lines: [ctr(`#c{${p1}}:#c{${p2}}=#d{${q1}}:#d{${q2}}`), ctr(`#c{${val(p1)}}:#c{${val(p2)}}=#d{${val(q1)}}:#d{${val(q2)}}`)], note: `$${p2}$ は、どちらの三角形にも入っているので、2回出てくる` }], warn: '左が「小さいほう：大きいほう」なら、右も同じ順にそろえる。' };
    const blocks: WhyBlock[] = [
      { lines: [ctr(`#c{${p1}}:#c{${p2}}=#d{${q1}}:#d{${q2}}`), ctr(`#c{${val(p1)}}:#c{${val(p2)}}=#d{${val(q1)}}:#d{${val(q2)}}`)], note: '① 図形どうしでくらべる（対応する辺の比）' },
      { lines: [ctr(`#c{${p1}}:#d{${q1}}=#c{${p2}}:#d{${q2}}`), ctr(`#c{${val(p1)}}:#d{${val(q1)}}=#c{${val(p2)}}:#d{${val(q2)}}`)], note: '② 1つの図形の中でくらべる（となり合う辺の比）' },
      { text: `①も②も、かけ算の式にすると **同じ2つの積** が出てくる。だから、どちらでも $x=${nv(v)}$。` },
    ];
    return { title: '比の式は、1通りだけ？', rule: '2通り作れる。**図形どうし** でくらべても、**1つの図形の中** でくらべても、同じ答えになる。', blocks, warn: '左と右で、くらべ方をそろえること。片方だけ順を変えると、まちがえる。' };
  }
  /** たしかめ：もう1つの組でも、比が同じ */
  check(ask0: string): string {
    const ask = this.S.some((p) => p.some((s) => key2(s) === key2(ask0))) ? ask0 : this.target;
    const j = this.S.findIndex((p) => p.some((s) => key2(s) === key2(ask)));
    const k = this.S.findIndex((p, q) => q !== j && p.every((s) => this.get(s)));
    if (j < 0 || k < 0 || !this.S[j].every((s) => this.get(s))) return '';
    const [a, c] = this.S[k].map((s) => this.get(s)!),
      [d, e] = this.S[j].map((s) => this.get(s)!);
    const [m, n] = low(a, d),
      [m2, n2] = low(c, e);
    if (m !== m2 || n !== n2) return '';
    /* はじめから簡単な比なら、同じ比を2回書かない */
    const eq = (p: Rat, q: Rat): string => (nv(p) === String(m) && nv(q) === String(n) ? `${m}:${n}` : `${nv(p)}:${nv(q)}=${m}:${n}`);
    return `となり合う辺でもくらべてみると、$${this.S[k][0]}:${this.S[j][0]}=${eq(a, d)}$、$${this.S[k][1]}:${this.S[j][1]}=${eq(c, e)}$。同じ比になっている！`;
  }
}
/** △ABC・四角形ABCD */
export const tn = (s: string): string => (names(s).length === 3 ? `△${s}` : `"四角形"${s}`);
/** 辺の名前を、アルファベット順に */
export const ord = (s: string): string => names(s).sort((p, q) => (p === 'O' ? -1 : q === 'O' ? 1 : p < q ? -1 : 1)).join('');
const lowS = (a: Rat, b: Rat): [string, string] => low(a, b).map(String) as [string, string];
const plainN = (r: Rat): string => nv(r).replace(/\[(\d+)\/(\d+)\]/, '$1/$2');
/** 選択肢の「k×x＝p×q」が、同じ解をもつか */
function sameEq(p: string, q: string, x: number): boolean {
  const ok = (s: string): boolean => {
    const m = /^\$(.+)×x=(.+)×(.+)\$$/.exec(s);
    if (!m) return false;
    const n = (t: string): number => {
      const f = /^\[(\d+)\/(\d+)\]$/.exec(t);
      return f ? Number(f[1]) / Number(f[2]) : Number(t);
    };
    return Math.abs(n(m[1]) * x - n(m[2]) * n(m[3])) < 1e-9;
  };
  return p === q || (ok(p) && ok(q));
}
export type { Line, Quiz };
