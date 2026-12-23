/* 図の中の相似：相似を証明してから、長さを求める。
 *
 * 図のつながりと仮定は defs.ts、比の式から長さを出すところは len.ts。ここでは、入力の形と、長さの確かめを書く。 */
import { UserError } from '../../core/step.ts';
import { foldP } from '../../figure/anglefig.ts';
import { lerpP, type P2 } from '../../figure/geom.ts';
import { poly, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, type Builder } from '../../kit/build.ts';
import { ctr, left, say } from '../../kit/line.ts';
import { ProofWriter, prepare, simT, type Proof } from '../../kit/proof.ts';
import type { Kind } from '../../kit/theme.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { PACKS, def, rarDef, type FigDef } from './defs.ts';
import { Nest, Twin, sideTag, type AMk, type SLab } from './fig.ts';
import type { Job, Part } from './job.ts';
import { Len, ord } from './len.ts';
import { less, nt, nv, qadd, qdiv, qmul, qnum, qsub, same, type Rat } from './num.ts';

export const cm = (r: Rat): string => `$${nv(r)}'cm'$`;
/** 長さの欄を読む */
export function rLen(v: Vals, i: number, name: string, o: { max?: number; int?: boolean } = {}): Rat {
  const r = rNum(v.f[i], /[A-Za-z′]$/.test(name) ? `${name} ` : name, { pos: true, max: o.max ?? 999, noFrac: true, ...(o.int ? { int: true } : {}) });
  if (100 % r.d !== 0) throw new UserError(`${name} の小数は、小数第2位までにしてください`);
  return r;
}

interface Need {
  d: FigDef;
  /** 図の形を決める数 */
  p?: number;
  q?: number;
  /** はじめから図に書いてある長さ（出す順に） */
  given: [string, Rat][];
  /** 図からすぐ分かる長さ（折り返して等しい辺など。before の手で説明する） */
  also?: [string, Rat][];
  rel?: string[];
  ask: string[];
  /** 図に書く長さの、線の上にない分（折る前の辺など） */
  extra?: (N: Nest) => El[];
  /** 証明の前に入れる手 */
  before?: (b: Builder, N: Nest, labs: SLab[]) => void;
  /** 証明を短くする（「…において」と清書をはぶく） */
  brief?: boolean;
  /** たしかめの文（省くと、となり合う辺の比で） */
  check?: string;
  /** 問題文に足す長さの書き方（省くと「AB＝…」をならべる） */
  given$?: string;
}

/** 図の形を動かす順（小さい動きから） */
const NUDGE: [number, number][] = [0, 0.03, -0.03, 0.06, -0.06, 0.1, -0.1, 0.15, -0.15, 0.22, -0.22, 0.3, -0.3].flatMap((x): [number, number][] => [0, 0.12, -0.12, 0.3, -0.3].map((y): [number, number] => [x, y]));
const memo = new Map<string, { N: Nest; proof: Proof }>();
/** 図をかいて、相似を証明しておく。図の形が同じなら、とっておいたものを使う */
export function build(d: FigDef, p?: number, q?: number): { N: Nest; proof: Proof } {
  const key = `${d.v} ${d.intro} ${p?.toFixed(4)} ${q?.toFixed(4)}`;
  const old = memo.get(key);
  if (old) return old;
  /* 細長すぎる形や、2つの三角形が合同になる形（BD＝CD など）では、図や証明がうまく作れない。
   * 長さは入力どおりに書いて、図の形だけを、かけるところまで少しずつ動かす */
  let r: ReturnType<typeof prepare> = null;
  for (const [dp, dq] of NUDGE) {
    r = prepare(d.src(p === undefined ? p : p + dp, q === undefined ? q : q + dq), d.given, simT(...d.pair), PACKS);
    if (r?.proof || p === undefined) break;
  }
  if (!r?.proof) throw new UserError('この長さでは、図がつぶれてかけません。もう少し近い長さにしてください');
  const out = { N: new Nest(r.d, d.extra?.(r.d)), proof: r.proof };
  if (memo.size > 300) memo.clear();
  memo.set(key, out);
  return out;
}
/** 相似条件に使った角を、同じ数の弧で */
export function angMarks(p: Proof): AMk[] {
  const m = p.moves.find((x) => x.k === 'cong')!;
  return m.from
    .filter((f) => f.k === 'ang')
    .flatMap((f, i): AMk[] => [f.a, f.b!].map((a) => ({ a, n: i + 1, pen: 'g', ...(Math.abs(p.d.deg(a) - 90) < 1e-4 ? { right: true } : {}) })))
    .filter((x, i, a) => a.findIndex((y) => y.a === x.a) === i);
}

export function job(o: Need, title: string): Job {
  const { d } = o;
  const { N, proof } = build(d, o.p, o.q);
  const list = o.given.map(([s, v]) => `$${s}=${nv(v)}'cm'$`).join('、');
  const asks = o.ask.map((s) => `$${ord(s)}$`).join('、');
  const simS = `$△${d.pair[0]}∽△${d.pair[1]}$`;
  const labs0: SLab[] = [...o.given.filter(([s]) => s.length === 2 && N.P[s[0]] && N.P[s[1]]).map(([s, v]): SLab => ({ s, v: nv(v) })), ...o.ask.slice(0, 1).map((s): SLab => ({ s, v: '#e{？}', pen: 'e' }))];
  const extra = o.extra?.(N) ?? [];
  const base = N.scene({ alt: d.alt, labs: labs0, extra });
  return {
    text: title,
    ask: { text: `${d.v === 'rar' ? '$△ABC$ の辺 $AB$ 上に点 $D$、辺 $AC$ 上に点 $E$ がある。' : d.intro}\n${o.given$ ?? list} のとき、\n(1) ${simS} を証明しよう。\n(2) ${asks} の長さを求めよう。` },
    start: '相似な三角形を見つけて、長さを求める',
    solve() {
      const b = steps();
      b.start([...(d.v === 'rar' ? [] : [say(d.given(N.d).map((g) => g.t).join('、'))]), say(`${o.given$ ?? list}`)], { label: '図に書きこむ', goal: '分かっていることを、図に書く', desc: `求めたいのは、赤い線 $${ord(o.ask[0])}$ の長さ。まず、相似な三角形をさがす`, fig: base });
      o.before?.(b, N, labs0.filter((l) => l.pen !== 'e'));
      const W = new ProofWriter(b, proof, N.F, { alt: d.alt, overlap: d.overlap, ...(d.other ? { other: d.other } : {}), skipOpen: !!o.brief, skipWhole: !!o.brief });
      W.plan();
      W.body();
      if (!o.brief) W.whole();
      const L = new Len(b, {
        pair: d.pair,
        ...(o.rel ? { rel: o.rel } : {}),
        known: Object.fromEntries([...o.given, ...(o.also ?? [])]),
        twin: new Twin({ p: N.poly(d.pair[0]), q: N.poly(d.pair[1]), na: d.pair[0], nb: d.pair[1], row: true }),
        base: { scene: (l) => N.scene({ ...l, tri: d.pair }), poly: (s) => N.poly(s) },
        from: o.brief ? 'joined' : 'base',
        alt: d.alt,
        angs: angMarks(proof),
      });
      const out = o.ask.map((s) => ({ s, r: L.solve(s) }));
      const ck = o.check ?? L.check(o.ask[o.ask.length - 1]);
      const last = out[out.length - 1];
      return b.done({
        answer: `${simS} が言えて、${out.map(({ s, r }) => `$${ord(s)}=${r.mx}'cm'$`).join('、')}`,
        check: ck || (last.r.root ? `$${last.r.mx}$ を2乗すると $${last.r.sq}$。かけ算の式の $x^2=${last.r.sq}$ と合っている。長さは正の数なので、正のほうだけが答え。` : `$${ord(last.s)}=${last.r.mx}'cm'$ を、もとの比の式に入れると、左と右が同じ比になる。`),
        doneGoal: '相似から、長さが求められた！',
      });
    },
  };
}
/** 打っているあいだの図 */
const peek = (read: (v: Vals) => Need): Kind['preview'] => (v) => {
  const o = read(v);
  const { N } = build(o.d, o.p, o.q);
  return N.scene({ alt: o.d.alt, tri: o.d.pair, labs: [...o.given.filter(([s]) => N.P[s[0]] && N.P[s[1]]).map(([s, x]): SLab => ({ s, v: nv(x) })), ...o.ask.slice(0, 1).map((s): SLab => ({ s, v: '#e{？}', pen: 'e' }))], ...(o.extra ? { extra: o.extra(N) } : {}) });
};
const G1 = '図の中の相似';
const G2 = '折り返し・正三角形';
const mk = (kind: Omit<Kind, 'preview' | 'f'> & { f: string[] }, need: (v: Vals) => Need, title: (o: Need) => string): Part => ({
  kind: { ...kind, f: kind.f.map((name) => ({ name, ops: '.', size: 's' as const })), preview: peek(need) },
  read: (v) => {
    const o = need(v);
    return job(o, title(o));
  },
});
const tl = (o: Need, head: string): string => `${head && `${head} `}${o.given.map(([s, v]) => `${s}=${nt(v)}`).join(' ')} → ${o.ask.map(ord).join('、')}`;
const opt = (name: string, items: string[]): { name: string; items: { v: string; t: string }[] } => ({ name, items: items.map((x) => ({ v: x.toLowerCase(), t: x })) });

/* ---- 平行線・対頂角 ---- */

const para = mk(
  {
    k: 'para',
    name: 'DE//BC の三角形',
    group: G1,
    sub: '小さい三角形と大きい三角形',
    form: '△ABC で、DE // BC\nAD = {0} cm\n{a} = {1} cm\n{b} = {2} cm\nのとき、対応する辺は？',
    f: ['AD', '2つめの長さ', '3つめの長さ'],
    o: [opt('2つめの辺', ['AB', 'DB']), opt('3つめの辺', ['DE', 'BC', 'AE', 'AC'])],
    ex: [vals('para', [6, 9, 12], ['ab', 'bc']), vals('para', [4, 2, 6], ['db', 'de']), vals('para', [5, 3, 10], ['db', 'ae'])],
    note: 'D は辺 AB 上、E は辺 AC 上の点',
  },
  (v) => {
    const w = rOpt(v, 0, ['ab', 'db'] as const),
      k = rOpt(v, 1, ['de', 'bc', 'ae', 'ac'] as const).toUpperCase();
    const AD = rLen(v, 0, 'AD'),
      x = rLen(v, 1, w.toUpperCase()),
      z = rLen(v, 2, k);
    if (w === 'ab' && !less(AD, x)) throw new UserError('D は辺 AB の上の点です。AD は、AB より短くしてください');
    const AB = w === 'ab' ? x : qadd(AD, x);
    /* 3つめの辺を、大きい三角形のほうの長さになおして、AB とくらべる */
    const big = qnum(qdiv(k === 'DE' || k === 'AE' ? qdiv(qmul(z, AB), AD) : z, AB));
    return { d: def('para'), p: qnum(qdiv(AD, AB)), q: k === 'DE' || k === 'BC' ? big : -big, given: [['AD', AD], [w === 'ab' ? 'AB' : 'DB', x], [k, z]], rel: ['ADB', 'AEC'], ask: [{ DE: 'BC', BC: 'DE', AE: 'AC', AC: 'AE' }[k]!], brief: true };
  },
  (o) => tl(o, 'DE//BC'),
);
const hour = mk(
  {
    k: 'hour',
    name: '砂時計の形',
    group: G1,
    sub: 'AB//CD で、線が交わる',
    form: 'AD と BC が点 O で交わり、AB // CD\nOA = {0} cm、OD = {1} cm\n{a} = {2} cm\nのとき、対応する辺は？',
    f: ['OA', 'OD', '3つめの長さ'],
    o: [opt('3つめの辺', ['AB', 'CD', 'OB', 'OC'])],
    ex: [vals('hour', [4, 6, 6], ['ab']), vals('hour', [9, 6, 8], ['cd']), vals('hour', [6, 8, 9], ['ob'])],
  },
  (v) => {
    const k = rOpt(v, 0, ['ab', 'cd', 'ob', 'oc'] as const).toUpperCase();
    const a = rLen(v, 0, 'OA'),
      d = rLen(v, 1, 'OD'),
      z = rLen(v, 2, k);
    if (same(a, d)) throw new UserError('OA と OD が同じ長さだと、相似比が 1：1 で、合同になります。ちがう長さにしてください');
    const near = qnum(qdiv(k === 'CD' || k === 'OC' ? qdiv(qmul(z, a), d) : z, a));
    return { d: def('hour'), p: qnum(qdiv(d, a)), q: k === 'AB' || k === 'CD' ? near : -near, given: [['OA', a], ['OD', d], [k, z]], ask: [{ AB: 'CD', CD: 'AB', OB: 'OC', OC: 'OB' }[k]!], brief: true };
  },
  (o) => tl(o, 'AB//CD'),
);
const trap = mk(
  {
    k: 'trap',
    name: '台形の対角線',
    group: G1,
    sub: '対角線を分ける長さ',
    form: 'AD // BC の台形 ABCD の対角線の交点を O とする\nAD = {0} cm、BC = {1} cm\n{a} = {2} cm のとき、{b} は？',
    f: ['AD', 'BC', '3つめの長さ'],
    o: [opt('3つめの辺', ['AC', 'BD', 'OA', 'OB', 'OC', 'OD']), opt('求める辺', ['OA', 'OB', 'OC', 'OD'])],
    ex: [vals('trap', [6, 9, 10], ['ac', 'oa']), vals('trap', [4, 6, 6], ['oa', 'oc']), vals('trap', [8, 12, 15], ['bd', 'ob'])],
  },
  (v) => {
    const k = rOpt(v, 0, ['ac', 'bd', 'oa', 'ob', 'oc', 'od'] as const).toUpperCase(),
      w = rOpt(v, 1, ['oa', 'ob', 'oc', 'od'] as const).toUpperCase();
    const a = rLen(v, 0, 'AD'),
      c = rLen(v, 1, 'BC'),
      z = rLen(v, 2, k);
    if (same(a, c)) throw new UserError('AD と BC が同じ長さだと、平行四辺形になります。ちがう長さにしてください');
    if (k === w) throw new UserError('求める辺が、もう分かっている辺と同じです。べつの辺をえらんでください');
    const line = (s: string): string => (/[AC]/.test(s.replace('O', '')) ? 'AC' : 'BD');
    if (line(k) !== line(w)) throw new UserError(`${k} だけでは、${w} は求められません。同じ対角線の上の辺をえらんでください`);
    return { d: def('trap'), p: qnum(qdiv(c, a)), given: [['AD', a], ['BC', c], [k, z]], rel: ['AOC', 'BOD'], ask: [w], brief: true };
  },
  (o) => tl(o, '台形'),
);
const pg = mk(
  {
    k: 'pg',
    name: '平行四辺形の中',
    group: G1,
    sub: '対角線と交わる線',
    form: '平行四辺形 ABCD の辺 BC 上に点 E をとり、\nAE と BD の交点を F とする\nAD = {0} cm、BE = {1} cm\n{a} = {2} cm\nのとき、対応する辺は？',
    f: ['AD', 'BE', '3つめの長さ'],
    o: [opt('3つめの辺', ['AF', 'EF', 'DF', 'BF'])],
    ex: [vals('pg', [9, 6, 6], ['af']), vals('pg', [10, 6, 3], ['ef']), vals('pg', [12, 8, 9], ['df'])],
  },
  (v) => {
    const k = rOpt(v, 0, ['af', 'ef', 'df', 'bf'] as const).toUpperCase();
    const a = rLen(v, 0, 'AD'),
      e = rLen(v, 1, 'BE'),
      z = rLen(v, 2, k);
    if (!less(e, a)) throw new UserError('E は辺 BC の上の点です。BE は、AD（＝BC）より短くしてください');
    return { d: def('pg'), p: qnum(qdiv(e, a)), given: [['AD', a], ['BE', e], [k, z]], ask: [{ AF: 'EF', EF: 'AF', DF: 'BF', BF: 'DF' }[k]!] };
  },
  (o) => tl(o, '平行四辺形'),
);

/* ---- 共通な角 ---- */

const anti = mk(
  {
    k: 'anti',
    name: '∠ADE＝∠ACB',
    group: G1,
    sub: '裏返って重なった三角形',
    form: '△ABC の辺 AB 上に D、辺 AC 上に E があり、\n∠ADE ＝ ∠ACB\nAD = {0} cm、AC = {1} cm\n{a} = {2} cm\nのとき、対応する辺は？',
    f: ['AD', 'AC', '3つめの長さ'],
    o: [opt('3つめの辺', ['AE', 'AB', 'DE', 'BC'])],
    ex: [vals('anti', [4, 8, 3], ['ae']), vals('anti', [6, 9, 12], ['bc']), vals('anti', [5, 10, 8], ['ab'])],
  },
  (v) => {
    const k = rOpt(v, 0, ['ae', 'ab', 'de', 'bc'] as const).toUpperCase();
    const a = rLen(v, 0, 'AD'),
      c = rLen(v, 1, 'AC'),
      z = rLen(v, 2, k);
    const r = qdiv(c, a);
    if (same(a, c)) throw new UserError('AD と AC が同じ長さだと、合同になります。ちがう長さにしてください');
    const AE = k === 'AE' ? z : k === 'AB' ? qdiv(z, r) : null,
      AB = AE && qmul(AE, r);
    if (AE && AB && (!less(AE, c) || !less(a, AB))) throw new UserError('この長さでは、D か E が、辺の外に出てしまいます。AD と AE を、もっと短くしてください');
    if (!AE && !less(a, c)) throw new UserError('AD は、AC より短くしてください');
    return { d: def('anti'), p: qnum(qdiv(a, c)), ...(AB ? { q: qnum(qdiv(AB, c)) } : {}), given: [['AD', a], ['AC', c], [k, z]], ask: [{ AE: 'AB', AB: 'AE', DE: 'BC', BC: 'DE' }[k]!] };
  },
  (o) => tl(o, '∠ADE=∠ACB'),
);
const share = mk(
  {
    k: 'share',
    name: '∠ABD＝∠ACB',
    group: G1,
    sub: '同じ辺が2回出てくる',
    form: '△ABC の辺 AC 上に点 D があり、\n∠ABD ＝ ∠ACB\nAD = {0} cm\n{a} = {1} cm\nのとき、{b} は？',
    f: ['AD', '2つめの長さ'],
    o: [opt('2つめの辺', ['AB', 'AC', 'DC']), opt('求める辺', ['AC', 'DC', 'AB'])],
    ex: [vals('share', [4, 6], ['ab', 'ac']), vals('share', [4, 6], ['ab', 'dc']), vals('share', [4, 5], ['dc', 'ab'])],
  },
  (v) => {
    const k = rOpt(v, 0, ['ab', 'ac', 'dc'] as const).toUpperCase(),
      w = rOpt(v, 1, ['ac', 'dc', 'ab'] as const).toUpperCase();
    const sq = w === 'AB';
    const a = rLen(v, 0, 'AD', { int: sq }),
      z = rLen(v, 1, k, { int: sq });
    if (k === w) throw new UserError('求める辺が、もう分かっている辺と同じです。べつの辺をえらんでください');
    if (k !== 'AB' && !sq) throw new UserError('AD と AC と DC は、たし算・ひき算だけで求められます。相似を使うなら、AB を入れるか、AB を求めてください');
    if (k !== 'DC' && !less(a, z)) throw new UserError(`AD は、${k} より短くしてください`);
    const AC = k === 'AC' ? z : k === 'DC' ? qadd(a, z) : qdiv(qmul(z, z), a);
    return { d: def('share'), p: Math.sqrt(qnum(a) / qnum(AC)), given: [['AD', a], [k, z]], rel: ['ADC'], ask: [w] };
  },
  (o) => tl(o, '∠ABD=∠ACB'),
);
const rar = mk(
  {
    k: 'rar',
    name: '辺の比と共通な角',
    group: G1,
    sub: '4つの長さから相似を言う',
    form: '△ABC の辺 AB 上に D、辺 AC 上に E がある\nAB = {0} cm、AC = {1} cm\nAD = {2} cm、AE = {3} cm\nBC = {4} cm のとき、DE は？',
    f: ['AB', 'AC', 'AD', 'AE', 'BC'],
    ex: [vals('rar', [9, 12, 4, 3, 12]), vals('rar', [10, 8, 4, 5, 12]), vals('rar', [9, 12, 6, 8, 10])],
    note: '比が等しい2組の辺が見つかる長さにする',
  },
  (v) => {
    const [ab, ac, ad, ae, bc] = ['AB', 'AC', 'AD', 'AE', 'BC'].map((n, i) => rLen(v, i, n, { max: 100 }));
    if (!less(ad, ab)) throw new UserError('D は辺 AB の上の点です。AD は、AB より短くしてください');
    if (!less(ae, ac)) throw new UserError('E は辺 AC の上の点です。AE は、AC より短くしてください');
    if (!less(bc, qadd(ab, ac)) || !less(ab, qadd(bc, ac)) || !less(ac, qadd(ab, bc))) throw new UserError('AB、AC、BC の長さでは、三角形ができません。1つの辺が、ほかの2つの和より短くなるようにしてください');
    const flat = same(qmul(ad, ac), qmul(ae, ab)),
      cross = same(qmul(ad, ab), qmul(ae, ac));
    if (!flat && !cross) throw new UserError('この長さでは、比が等しくなる2組の辺が見つかりません。△ADE と △ABC は相似とはいえないので、長さを見なおしてください');
    return { d: rarDef(qnum(ab), qnum(ac), qnum(ad), qnum(ae), !flat), given: [['AB', ab], ['AC', ac], ['AD', ad], ['AE', ae], ['BC', bc]], ask: ['DE'] };
  },
  (o) => tl(o, ''),
);

/* ---- 直角三角形 ---- */

const alt = mk(
  {
    k: 'alt',
    name: '直角からの垂線',
    group: G1,
    sub: '3辺から、垂線や分けた長さ',
    form: '∠A = 90°の △ABC で、A から BC に垂線 AD をひく\nAB = {0} cm、BC = {1} cm\nCA = {2} cm のとき、{a} は？',
    f: ['AB', 'BC', 'CA'],
    o: [opt('求める長さ', ['AD', 'BD', 'CD'])],
    ex: [vals('alt', [15, 25, 20], ['ad']), vals('alt', [6, 10, 8], ['bd']), vals('alt', [5, 13, 12], ['ad'])],
    note: '直角三角形になる長さ（6、10、8 など）を入れる',
  },
  (v) => {
    const w = rOpt(v, 0, ['ad', 'bd', 'cd'] as const).toUpperCase();
    const [ab, bc, ca] = ['AB', 'BC', 'CA'].map((n, i) => rLen(v, i, n));
    if (!same(qadd(qmul(ab, ab), qmul(ca, ca)), qmul(bc, bc))) throw new UserError('この3辺では、∠A が 90°になりません。6、10、8 や 5、13、12 のような、直角三角形になる長さにしてください');
    return { d: def(w === 'CD' ? 'altc' : 'alt'), p: qnum(qdiv(qmul(ab, ab), qmul(bc, bc))), given: [['AB', ab], ['BC', bc], ['CA', ca]], rel: ['BDC'], ask: [w] };
  },
  (o) => tl(o, '直角三角形'),
);
const foot2 = mk(
  {
    k: 'alt2',
    name: '垂線と BD・CD',
    group: G1,
    sub: '2乗の式になる長さ',
    form: '∠A = 90°の △ABC で、A から BC に垂線 AD をひく\nBD = {0} cm、CD = {1} cm\nのとき、{a} は？',
    f: ['BD', 'CD'],
    o: [opt('求める長さ', ['AD', 'AB', 'AC'])],
    ex: [vals('alt2', [4, 9], ['ad']), vals('alt2', [4, 5], ['ab']), vals('alt2', [3, 6], ['ad'])],
    note: '長さは整数で入れる',
  },
  (v) => {
    const w = rOpt(v, 0, ['ad', 'ab', 'ac'] as const).toUpperCase();
    const a = rLen(v, 0, 'BD', { int: true }),
      c = rLen(v, 1, 'CD', { int: true });
    return { d: def(w === 'AD' ? 'alt2' : w === 'AB' ? 'alt' : 'altc'), p: qnum(qdiv(a, qadd(a, c))), given: [['BD', a], ['CD', c]], rel: ['BDC'], ask: [w] };
  },
  (o) => tl(o, '直角三角形'),
);
const sq = mk(
  {
    k: 'sq',
    name: '長方形と直角',
    group: G1,
    sub: '∠AEF が 90°の図',
    form: '長方形 ABCD の辺 BC 上に E、辺 CD 上に F があり、\n∠AEF = 90°\nAB = {0} cm、BE = {1} cm\nEC = {2} cm のとき、CF は？',
    f: ['AB', 'BE', 'EC'],
    ex: [vals('sq', [6, 4, 3]), vals('sq', [8, 6, 4]), vals('sq', [9, 3, 6])],
  },
  (v) => {
    const [ab, be, ec] = ['AB', 'BE', 'EC'].map((n, i) => rLen(v, i, n));
    const w = qadd(be, ec);
    if (less(ab, qdiv(qmul(be, ec), ab))) throw new UserError('この長さでは、点 F が辺 CD の外に出てしまいます。AB を、もっと長くしてください');
    return { d: def('sq'), p: qnum(qdiv(be, w)), q: qnum(qdiv(ab, w)), given: [['AB', ab], ['BE', be], ['EC', ec]], ask: ['CF'] };
  },
  (o) => tl(o, '長方形'),
);

/* ---- 正三角形・折り返し ---- */

const eq60 = mk(
  {
    k: 'eq60',
    name: '正三角形と60°',
    group: G2,
    sub: '∠ADE が 60°の図',
    form: '1辺が {0} cm の正三角形 ABC\n辺 BC 上に D、辺 AC 上に E があり、∠ADE = 60°\nBD = {1} cm のとき、CE は？',
    f: ['1辺', 'BD'],
    ex: [vals('eq60', [9, 3]), vals('eq60', [10, 4]), vals('eq60', [12, 6])],
  },
  (v) => {
    const a = rLen(v, 0, '1辺'),
      d = rLen(v, 1, 'BD');
    if (!less(d, a)) throw new UserError('D は辺 BC の上の点です。BD は、1辺より短くしてください');
    return {
      d: def('eq60'),
      p: qnum(qdiv(d, a)),
      given: [['AB', a], ['BC', a], ['BD', d]],
      given$: `1辺が $${nv(a)}'cm'$、$BD=${nv(d)}'cm'$`,
      rel: ['BDC'],
      ask: ['CE'],
    };
  },
  (o) => `正三角形 1辺${nt(o.given[0][1])} BD=${nt(o.given[2][1])} ∠ADE=60° → CE`,
);
/** 折る前の紙が、ぱたんと折れる動き。p、q は折り目、x は動く頂点（図の座標） */
function flap(N: Nest, base: Scene, p: P2, q: P2, x: P2): { fig: Scene; tween: (t: number) => Scene; ms: number } {
  const [a, b, c] = [p, q, x].map(N.px);
  const at = (t: number): Scene => {
    const e = poly('flap', [a, foldP(c, a, b, t), b], { pen: 'd', fill: 0.22, w: 2.6, enter: 'none' });
    return { ...base, els: [...base.els.filter((z) => z.k !== 'txt'), e, ...base.els.filter((z) => z.k === 'txt')] };
  };
  return { fig: at(1), tween: at, ms: 2200 };
}
const fold = mk(
  {
    k: 'fold',
    name: '長方形の折り返し',
    group: G2,
    sub: '頂点が向かいの辺に重なる',
    form: '長方形 ABCD を、折り目 AE で折ると、\nD が辺 BC 上の点 F に重なった\nAB = {0} cm、BF = {1} cm\nAD = {2} cm のとき、{a} は？',
    f: ['AB', 'BF', 'AD'],
    o: [{ name: '求める長さ', items: [{ v: 'ce', t: 'CE' }, { v: 'ef', t: 'EF' }] }],
    ex: [vals('fold', [8, 6, 10], ['ce']), vals('fold', [8, 6, 10], ['ef']), vals('fold', [12, 9, 15], ['ce'])],
    note: '△ABF が直角三角形になる長さ（8、6、10 など）を入れる',
  },
  (v) => {
    const w = rOpt(v, 0, ['ce', 'ef'] as const).toUpperCase();
    const [ab, bf, ad] = ['AB', 'BF', 'AD'].map((n, i) => rLen(v, i, n));
    if (!same(qadd(qmul(ab, ab), qmul(bf, bf)), qmul(ad, ad))) throw new UserError('この長さでは、折った D が辺 BC に重なりません。8、6、10 や 12、9、15 のような長さにしてください');
    const D = (N: Nest): P2 => [N.d.P.C[0], N.d.P.A[1]];
    return {
      d: def('fold'),
      p: qnum(qdiv(bf, ad)),
      given: [['AB', ab], ['BF', bf], ['AD', ad]],
      also: [['AF', ad], ['BC', ad]],
      rel: ['BFC'],
      ask: [w],
      extra: (N) => [sideTag('Lad', N.P.A, N.px(D(N)), nv(ad), N.P.F)],
      before: (b, N, labs) =>
        b.add([left('#d{AF=AD}'), left('#d{∠AFE=∠ADE=90°}')], {
          label: '折った所を見る',
          goal: '折って重なった辺と角は、等しいことを使う',
          desc: `折った三角形は、もとの三角形と **合同**。だから $AF=AD=${nv(ad)}'cm'$、$F$ の角は直角`,
          ...flap(N, N.scene({ alt: def('fold').alt, labs: [...labs, { s: 'AF', v: nv(ad), pen: 'd' }] }), N.d.P.A, N.d.P.E, D(N)),
          quiz: choose('折ったあとの辺 $AF$ と、長さが等しいのは？', '$AD$', [['$AB$', '折って動いたのは、どの頂点かな？'], ['$BC$ の半分', '折る前に、$F$ の場所にあった点は、どれかな？'], ['$EF$', '折り目の上の点 $A$ は、動いていないよ。$A$ から $F$ までは、折る前は、どこからどこまで？']]),
          why: { title: 'なぜ、折った辺と角は等しいの？', rule: '折るだけでは、**長さも角も変わらない**。折る前と、折ったあとの形は合同になる。', blocks: [{ play: [0, 0.5, 1].map((t) => flap(N, N.scene({ alt: '折っているところ', labs: [] }), N.d.P.A, N.d.P.E, D(N)).tween(t)), note: '点 $D$ が、点 $F$ に重なる' }], warn: '「折り返した」と書いてあったら、等しい辺と角を、かならず図に書きこむ。' },
        }),
    };
  },
  (o) => tl(o, '折り返し'),
);
const tri60 = mk(
  {
    k: 'tri60',
    name: '正三角形の折り返し',
    group: G2,
    sub: '頂点が向かいの辺に重なる',
    form: '正三角形 ABC を、折り目 DE で折ると、\nA が辺 BC 上の点 F に重なった\nBD = {0} cm、BF = {1} cm\nDF = {2} cm のとき、{a} は？',
    f: ['BD', 'BF', 'DF'],
    o: [{ name: '求める長さ', items: [{ v: 'ce', t: 'CE' }, { v: 'ef', t: 'EF' }] }],
    ex: [vals('tri60', [16, 6, 14], ['ce']), vals('tri60', [16, 6, 14], ['ef']), vals('tri60', [8, 3, 7], ['ce'])],
    note: '折って重なる長さ（16、6、14 や 8、3、7 など）を入れる',
  },
  (v) => {
    const w = rOpt(v, 0, ['ce', 'ef'] as const).toUpperCase();
    const [bd, bf, df] = ['BD', 'BF', 'DF'].map((n, i) => rLen(v, i, n));
    const s = qadd(bd, df);
    if (!same(qmul(df, df), qsub(qadd(qmul(bd, bd), qmul(bf, bf)), qmul(bd, bf))) || !less(bf, s)) throw new UserError('この長さでは、折った A が辺 BC に重なりません。16、6、14 や 8、3、7 のような長さにしてください');
    const A = (N: Nest): P2 => {
      const { B, C } = N.d.P;
      const m = lerpP(B, C, 0.5),
        L = C[0] - B[0];
      return [m[0], m[1] + (L * Math.sqrt(3)) / 2];
    };
    return {
      d: def('tri60'),
      p: qnum(qdiv(bf, s)),
      given: [['BD', bd], ['BF', bf], ['DF', df]],
      also: [['BC', s]],
      rel: ['BFC'],
      ask: [w],
      before: (b, N, labs) => {
        b.add([left(`#d{DA=DF=${nv(df)}}`), left(`BC=AB=BD+DA=${nv(bd)}+#d{${nv(df)}}=${nv(s)}`)], {
          label: '折った所を見る',
          goal: '折って重なった辺は等しいことから、1辺を出す',
          desc: `折って重なるから $DA=DF$。正三角形の1辺は $BD+DA=${nv(s)}'cm'$`,
          ...flap(N, N.scene({ alt: def('tri60').alt, labs }), N.d.P.D, N.d.P.E, A(N)),
          quiz: choose('正三角形の1辺の長さは？', `$${nv(s)}'cm'$`, [
            [`$${nv(bd)}'cm'$`, '$BD$ は、辺 $AB$ の一部だよ。残りの $DA$ は、折ると、どの辺に重なるかな？'],
            [`$${nv(qadd(bd, bf))}'cm'$`, '辺 $AB$ は、$BD$ と $DA$ でできているよ。$DA$ と等しいのは、どの辺かな？'],
            [`$${nv(qadd(qadd(bd, bf), df))}'cm'$`, 'それは、$△DBF$ のまわりの長さだよ'],
          ]),
          why: { title: 'なぜ、DA と DF は等しいの？', rule: '折るだけでは、**長さは変わらない**。$DA$ が動いて、$DF$ に重なった。', blocks: [{ play: [0, 0.5, 1].map((t) => flap(N, N.scene({ alt: '折っているところ', labs: [] }), N.d.P.D, N.d.P.E, A(N)).tween(t)), note: '点 $A$ が、点 $F$ に重なる' }, { lines: [ctr('AB=BD+DA=BD+DF')] }], warn: '折り返しの問題では、「重なる辺は等しい」「重なる角は等しい」を、はじめに図に書く。' },
        });
      },
    };
  },
  (o) => tl(o, '折り返し'),
);

export const NEST: Part[] = [para, hour, trap, pg, anti, share, rar, alt, foot2, sq, eq60, fold, tri60];
