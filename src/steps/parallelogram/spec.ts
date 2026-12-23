/* 平行四辺形の性質の見分け（prop）、長方形・ひし形・正方形になる条件（spec）、四角形の仲間分け（kin）。 */
import { UserError } from '../../core/step.ts';
import { wedge, type AngSpec, type LineSpec } from '../../figure/anglefig.ts';
import { at, boxAt as box, paper } from '../../figure/chart.ts';
import { circ, poly, txt, type El, type Scene } from '../../figure/scene.ts';
import { eq, say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { G_COND, G_SPEC, M, pgAt, pgFig, turnFig, turnPg, type P2, type Pg, type PgFig, type Sub } from './base.ts';
import { choose, steps, why } from './kitx.ts';
import { whyAdj, whyDia, whyOpp, whySide } from './whys.ts';

/* ================= 性質の見分け ================= */

type Deco = NonNullable<PgFig['s']>;
interface Prop {
  v: string;
  t: string;
  m: string;
  /** 定義・性質（定理）・平行から言えること・いつもとはかぎらない */
  c: 'def' | 'thm' | 'par' | 'no';
  s: Deco;
  a?: (g: Pg) => AngSpec[];
  o?: boolean;
  /** どこの話か */
  at: string;
  note: string;
}
const w = (id: string, a: P2, o: P2, b: P2, pen: Pen, n: number = 1): AngSpec => ({ id, w: wedge(a, o, b), pen, n });
const angA = (g: Pg): AngSpec => w('A', g.B, g.A, g.D, 'a'),
  angB = (g: Pg, pen: Pen = 'c'): AngSpec => w('B', g.A, g.B, g.C, pen),
  angC = (g: Pg): AngSpec => w('C', g.B, g.C, g.D, 'a'),
  angD = (g: Pg): AngSpec => w('D', g.A, g.D, g.C, 'c');
const H = (pen: Pen, x: Partial<LineSpec> = {}): Partial<LineSpec> => ({ pen, w: 4, ...x });
export const PROPS: Prop[] = [
  { v: 'par', t: 'AB // DC、AD // BC', m: 'AB//DC$、$AD//BC', c: 'def', s: { AB: H('a', { par: 2 }), DC: H('a', { par: 2 }), AD: H('c', { par: 1 }), BC: H('c', { par: 1 }) }, at: '向かい合う2組の辺の **平行**', note: '2組の向かい合う辺がそれぞれ平行な四角形が、平行四辺形' },
  { v: 'side', t: 'AB＝DC、AD＝BC', m: 'AB=DC$、$AD=BC', c: 'thm', s: { AB: H('a'), DC: H('a'), AD: H('c'), BC: H('c') }, at: '向かい合う2組の辺の **長さ**', note: '平行四辺形の、2組の向かい合う辺は、それぞれ等しい' },
  { v: 'ang', t: '∠A＝∠C、∠B＝∠D', m: '∠A=∠C$、$∠B=∠D', c: 'thm', s: {}, a: (g) => [angA(g), angC(g), angB(g), angD(g)], at: '向かい合う2組の **角**', note: '平行四辺形の、2組の向かい合う角は、それぞれ等しい' },
  { v: 'dia', t: 'OA＝OC、OB＝OD', m: 'OA=OC$、$OB=OD', c: 'thm', s: { AO: H('a'), CO: H('a'), BO: H('c'), DO: H('c') }, o: true, at: '対角線を、交点 $O$ で **分けた長さ**', note: '平行四辺形の対角線は、それぞれの中点で交わる' },
  { v: 'sum', t: '∠A＋∠B＝180°', m: '∠A+∠B=180°', c: 'par', s: { AD: { par: 1 }, BC: { par: 1 } }, a: (g) => [angA(g), angB(g)], at: 'となり合う2つの角の **和**', note: '$AD//BC$ だから、錯角を使って $180°$ と言える' },
  { v: 'len', t: 'AC＝BD', m: 'AC=BD', c: 'no', s: { AC: H('a'), BD: H('c') }, o: true, at: '2本の対角線の **長さ**', note: 'かたむくと、一方の対角線が長く、もう一方が短くなる。等しいのは、長方形のとき' },
  { v: 'perp', t: 'AC⊥BD', m: 'AC⊥BD', c: 'no', s: { AC: H('a'), BD: H('c') }, a: (g) => [w('vv', g.C, g.O, g.D, 'd')], o: true, at: '2本の対角線の **交わる角**', note: '垂直になるのは、となり合う辺も等しい、ひし形のとき' },
  { v: 'near', t: 'AB＝BC', m: 'AB=BC', c: 'no', s: { AB: H('a'), BC: H('c') }, at: '**となり合う** 辺の長さ', note: '等しいのは、向かい合う辺。となり合う辺も等しいのは、ひし形のとき' },
  { v: 'adj', t: '∠A＝∠B', m: '∠A=∠B', c: 'no', s: {}, a: (g) => [angA(g), angB(g)], at: '**となり合う** 角の大きさ', note: 'となり合う角は、たして $180°$。等しいのは、どちらも $90°$ の長方形のとき' },
  { v: 'half', t: 'OA＝OB', m: 'OA=OB', c: 'no', s: { AO: H('a'), BO: H('c') }, o: true, at: '**べつの対角線** の、半分どうし', note: 'まん中で分かれるのは、1本ずつの話。$OA=OB$ になるのは、長方形のとき' },
  { v: 'bis', t: '∠ABD＝∠CBD', m: '∠ABD=∠CBD', c: 'no', s: { BD: {} }, a: (g) => [w('p', g.A, g.B, g.D, 'a'), w('q', g.D, g.B, g.C, 'c')], at: '対角線で **分けた2つの角**', note: '対角線が角を2等分するのは、ひし形のとき' },
  { v: 'cong', t: '△ABC≡△CDA', m: '△ABC≡△CDA', c: 'thm', s: { AC: {} }, at: '対角線 $AC$ で **分けた2つの三角形**', note: '向かい合う辺がそれぞれ等しく、$AC$ は共通。3組の辺がそれぞれ等しい' },
];
const CLS: Record<Prop['c'], string> = { def: '平行四辺形の **定義**', thm: '平行四辺形の **性質**（証明できること）', par: '**平行線の性質** から言えること', no: 'いつも成り立つとは **かぎらない**' };
const congBack = (g: Pg): El[] => [poly('t1', [g.A, g.B, g.C], { pen: 'a', fill: 0.2, line: false }), poly('t2', [g.C, g.D, g.A], { pen: 'c', fill: 0.2, line: false })];
const propFig = (p: Prop, g: Pg, o: { on?: boolean; hot?: boolean; prev?: Scene | null; h?: number } = {}): Scene =>
  pgFig(g, { h: o.h ?? 214, s: o.on === false ? Object.fromEntries(Object.keys(p.s).filter((k) => k.length === 2 && 'AC BD AO BO CO DO'.includes(k)).map((k) => [k, {}])) : p.s, angs: o.on === false ? [] : p.a?.(g), o: p.o, back: p.v === 'cong' && o.on !== false ? congBack(g) : [], alt: `平行四辺形 ABCD。${p.t.replace(/\/\//g, '平行')} の場所に色をつけた図` }, o.prev);
const GEN = (b: number = 62): Pg => pgAt(b, 128, 196, 32);

export const prop: Sub<Prop> = {
  kind: {
    k: 'prop',
    name: '定義と性質',
    group: G_COND,
    sub: 'いつも成り立つ？ 定義？ 性質？',
    form: '▱ABCD（対角線の交点は O）で、\n{a} は、いつも成り立つ？',
    f: [],
    o: [{ name: 'ことがら', items: PROPS.map((p) => ({ v: p.v, t: p.t })) }],
    ex: [vals('prop', [], ['side']), vals('prop', [], ['len']), vals('prop', [], ['par']), vals('prop', [], ['sum']), vals('prop', [], ['bis'])],
  },
  read: (v) => PROPS.find((p) => p.v === rOpt(v, 0, PROPS.map((q) => q.v)))!,
  fig: (p) => propFig(p, GEN()),
  text: (p) => `平行四辺形で ${p.t.replace(/ \/\/ /g, '//')} はいつも成り立つ？`,
  ask: (p) => ({ text: `$▱ABCD$（対角線の交点は $O$）で、$${p.m}$ は、いつも成り立つ？ 成り立つなら、それは **定義**？ **性質**？` }),
  start: () => 'いつも成り立つかを調べる',
  solve(p) {
    const b = steps(),
      g = GEN(),
      ok = p.c !== 'no';
    b.start(say(M(p.m)), { label: '調べること', goal: 'いつも成り立つかを調べる', desc: '「たまたま、この図で成り立つ」ではなく、**どんな平行四辺形でも** 成り立つかを考える', fig: propFig(p, g, { on: false }) });
    b.add(say(p.at), {
      label: '図のどこの話か',
      goal: '何と何をくらべているのかを見る',
      desc: '記号を、図の場所におきかえる',
      fig: propFig(p, g),
      quiz: choose(`$${p.m}$ は、どこの話？`, p.at, PROPS.filter((q) => q.v !== p.v && q.at !== p.at && (q.at.slice(0, 3) !== p.at.slice(0, 3) || q.c !== p.c)).filter((_, i) => i % 3 === 1).slice(0, 2).map((q): [string, string] => [q.at, '点の名前を1つずつ、図の上で指さしてみよう'])),
    });
    if (ok) {
      const of = p.v === 'ang' ? 'ang' : p.v === 'dia' ? 'dia' : 'side';
      const T = turnPg(62),
        end = propFig(p, T, { h: 232 });
      b.add(say(p.c === 'def' ? '**言葉の約束** なので、いつも成り立つ' : p.c === 'par' ? eqTxt : '半回転させると、**自分にぴったり重なる**'), {
        label: 'なぜ成り立つかを見る',
        goal: 'どんな平行四辺形でも言えるわけを考える',
        desc: p.note,
        fig: end,
        ...(p.c === 'thm' ? { tween: (t: number): Scene => (t >= 1 ? end : turnFig(T, 180 * Math.min(1, t * 1.1), of)), ms: 2600 } : {}),
        quiz: choose(`$${p.m}$ は、いつも成り立つ？`, 'いつも成り立つ', [['成り立つとはかぎらない', p.c === 'def' ? '「平行四辺形」という名前の意味を、思い出そう' : 'かたむきを変えた平行四辺形でも、成り立っているか、たしかめてみよう']]),
        why: p.c === 'def' ? why('定義って、なに？', '**定義** は、言葉の意味を決めた約束。証明しなくても、使ってよい。', [{ lines: [say('平行四辺形：2組の向かい合う辺が、それぞれ **平行** な四角形')], note: 'ここから出発して、辺・角・対角線の性質を証明していく' }], '「2組の辺が等しい四角形」は、定義ではなく、証明できること（平行四辺形になるための条件）。') : p.c === 'par' ? whyAdj('∠A', '∠B', '∠A') : p.v === 'dia' ? whyDia(62) : p.v === 'ang' ? whyOpp(62) : whySide(62),
      });
    } else {
      /* かたむけたり、のばしたりして、くずれる形を見せる */
      const special = ['perp', 'near', 'bis'].includes(p.v),
        g0 = special ? pgAt(62, 150, 150, 32) : pgAt(90, 128, 196, 32),
        last = GEN(52);
      const path = (t: number): Pg => (special ? pgAt(62 - 10 * t, 150 - 22 * t, 150 + 46 * t, 32) : pgAt(90 - 38 * t, 128, 196, 32));
      b.add(say(`${special ? 'ひし形' : '長方形'}のときは成り立つが、形を変えると **くずれる**`), {
        label: '形を変えてみる',
        goal: '成り立たない平行四辺形をさがす',
        desc: p.note,
        fig: propFig(p, last),
        tween: (t) => propFig(p, path(t)),
        ms: 2600,
        quiz: choose(`$${p.m}$ は、いつも成り立つ？`, '成り立つとはかぎらない', [['いつも成り立つ', 'もっとかたむいた平行四辺形や、横に長い平行四辺形で、たしかめてみよう']]),
        why: why('なぜ、「かぎらない」と言えるの？', '成り立たない平行四辺形（**反例**）が、1つでもあれば、「いつも」とは言えない。', [{ play: [propFig(p, g0), propFig(p, last)], note: `左の形からくずしていくと、$${p.m}$ ではなくなる。それでも、平行四辺形のまま`.replace('左の形', 'はじめの形') }], '「成り立つこともある」と「いつも成り立つ」は、ちがう。'),
      });
    }
    b.add(say(CLS[p.c]), {
      label: ok ? '定義か、性質か' : 'まとめる',
      goal: ok ? '約束なのか、証明することなのかを分ける' : 'どんなときに成り立つかを言う',
      desc: p.c === 'def' ? '名前の意味を決めた約束だから、**定義**。証明はいらない' : p.c === 'thm' ? '定義（2組の辺が平行）から **証明できる** ことだから、性質' : p.c === 'par' ? '2組の辺が平行だから、平行線の角の性質が、そのまま使える' : p.note,
      quiz: choose(ok ? 'これは、定義？ 性質？' : 'まちがいやすいのは、なぜ？', ok ? CLS[p.c] : '**特別な** 平行四辺形では、成り立つから', ok ? (['def', 'thm', 'par'] as const).filter((c) => c !== p.c).map((c): [string, string] => [CLS[c], c === 'def' ? '定義は「2組の向かい合う辺が、それぞれ平行」。それ以外は、証明して使うものだよ' : c === 'thm' ? '辺・角・対角線について、名前の約束から **証明する** もののことだよ' : '平行線の錯角や同位角だけで、すぐに言えるかな？']) : [['どの平行四辺形でも、成り立つから', 'さっき、くずれる形が見つかったね'], ['1つも成り立たないから', 'ひし形や長方形も、平行四辺形の仲間だよ']]),
      why: ok ? why('なぜ、定義と性質を分けるの？', '証明で「平行四辺形である」と **示したい** ときに、まだ示していない性質を使ってしまわないため。', [{ lines: [eq('"定義"', '"2組の辺が平行"', '='), eq('"性質"', '"辺・角・対角線"', '=')], note: '定義 → 性質 の順に、証明される' }], '**証明したい性質そのもの** を、証明の中で使うのは、まちがい。') : why('なぜ、特別な形だと成り立つの？', '長方形は **角** が、ひし形は **辺** が、ふつうの平行四辺形よりも、そろっているから。', [{ fig: venn({ hot: [['perp', 'near', 'bis'].includes(p.v) ? 'rh' : 're'] }), note: 'いつも成り立つのは、色のついた所だけ' }], '問題文に「長方形」「ひし形」と書いてあるときだけ、使ってよい。'),
    });
    return b.done({ answer: ok ? `いつも成り立つ。${CLS[p.c]}` : `いつも成り立つとは **かぎらない**`, check: ok ? (p.c === 'def' ? '平行四辺形なら、かならず2組の辺が平行。逆に、2組の辺が平行なら、かならず平行四辺形。' : 'まとめの「動かす図」で頂点を動かしても、いつも成り立っている。') : `${p.note}。だから、平行四辺形というだけでは、使えない。`, doneGoal: '見分けられた' });
  },
  make: (t) => vals('prop', [], [t.pick(PROPS).v]),
};
const eqTxt = '平行線の **錯角** で写すと、一直線になる';

/* ================= 長方形・ひし形・正方形になる条件 ================= */

type Shape = 'pa' | 're' | 'rh';
type Ck = 'a90' | 'dl' | 'ab' | 'oo' | 'sd' | 'dp' | 'bi' | 'op' | 'x0';
export const SN: Record<Shape | 'sq', string> = { pa: '平行四辺形', re: '長方形', rh: 'ひし形', sq: '正方形' };
/** r：長方形になる、h：ひし形になる、n：何も変わらない（はじめから成り立っている） */
const CK: Record<Exclude<Ck, 'x0'>, { t: string; m: string; r: 'r' | 'h' | 'n'; d: string; say: string }> = {
  a90: { t: '∠A＝90°', m: '∠A=90°', r: 'r', d: '$∠C$ も $90°$、となりの $∠B$、$∠D$ は $180°-90°=90°$。**4つの角がぜんぶ直角**', say: '1つの角が直角' },
  dl: { t: 'AC＝BD', m: 'AC=BD', r: 'r', d: '$△ABC≡△DCB$（3組の辺）だから $∠B=∠C$。たして $180°$ なので、どちらも $90°$', say: '対角線の長さが等しい' },
  ab: { t: '∠A＝∠B', m: '∠A=∠B', r: 'r', d: 'となり合う角の和は $180°$。等しいなら、どちらも $90°$', say: 'となり合う角が等しい' },
  oo: { t: 'OA＝OB', m: 'OA=OB', r: 'r', d: '$OA$ は $AC$ の半分、$OB$ は $BD$ の半分。半分どうしが等しいから、$AC=BD$', say: '対角線の半分どうしが等しい' },
  sd: { t: 'AB＝BC', m: 'AB=BC', r: 'h', d: '$AB=DC$、$BC=AD$ なので、となり合う辺も等しければ、**4つの辺がぜんぶ等しい**', say: 'となり合う辺が等しい' },
  dp: { t: 'AC⊥BD', m: 'AC⊥BD', r: 'h', d: '$OA=OC$、$OB$ は共通、間の角が $90°$ で、$△OAB≡△OCB$。だから $AB=BC$', say: '対角線が垂直に交わる' },
  bi: { t: '∠ABD＝∠CBD', m: '∠ABD=∠CBD', r: 'h', d: '$∠CBD=∠ADB$（錯角）なので、$∠ABD=∠ADB$。$△ABD$ は二等辺三角形で、$AB=AD$', say: '対角線が角を2等分する' },
  op: { t: 'AB＝DC', m: 'AB=DC', r: 'n', d: '向かい合う辺は、平行四辺形なら **はじめから等しい**。新しいことは、何も分からない', say: '向かい合う辺が等しい' },
};
interface SpecP {
  s: Shape;
  c: Exclude<Ck, 'x0'>[];
}
export function resultOf(s: Shape, c: readonly Exclude<Ck, 'x0'>[]): Shape | 'sq' {
  const r = s === 're' || c.some((x) => CK[x].r === 'r'),
    h = s === 'rh' || c.some((x) => CK[x].r === 'h');
  return r && h ? 'sq' : r ? 're' : h ? 'rh' : 'pa';
}
/** 形の3つの数：∠B、AB、BC */
type Form = [number, number, number];
const FORM: Record<Shape | 'sq', Form> = { pa: [62, 118, 178], re: [90, 118, 178], rh: [62, 146, 146], sq: [90, 140, 140] };
const mixF = (a: Form, b: Form, t: number): Form => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as unknown as Form;
const pgF = (f: Form): Pg => pgAt(f[0], f[1], f[2], 34);
/** その形だと分かっていることの印 */
function markS(k: string, g: Pg, pen: Pen = 'b'): { s: Deco; a: AngSpec[] } {
  const R = (id: string, a: P2, o: P2, b: P2): AngSpec => ({ id, w: wedge(a, o, b), right: true, pen });
  switch (k) {
    case 'a90': return { s: {}, a: [R('rA', g.B, g.A, g.D)] };
    case 're': return { s: {}, a: [R('rA', g.B, g.A, g.D), R('rB', g.A, g.B, g.C), R('rC', g.B, g.C, g.D), R('rD', g.C, g.D, g.A)] };
    case 'rh': return { s: { AB: { tick: 1, pen }, BC: { tick: 1, pen }, DC: { tick: 1, pen }, AD: { tick: 1, pen } }, a: [] };
    case 'dl': return { s: { AC: { pen, w: 4 }, BD: { pen, w: 4 } }, a: [] };
    case 'ab': return { s: {}, a: [w('wA', g.B, g.A, g.D, pen), w('wB', g.A, g.B, g.C, pen)] };
    case 'oo': return { s: { AO: { pen, w: 4, tick: 1 }, BO: { pen, w: 4, tick: 1 }, CO: {}, DO: {} }, a: [] };
    case 'sd': return { s: { AB: { pen, w: 4, tick: 1 }, BC: { pen, w: 4, tick: 1 } }, a: [] };
    case 'dp': return { s: { AC: {}, BD: {} }, a: [R('rO', g.C, g.O, g.D)] };
    case 'bi': return { s: { BD: {} }, a: [w('p', g.A, g.B, g.D, pen), w('q', g.D, g.B, g.C, pen)] };
    case 'op': return { s: { AB: { pen, w: 4, tick: 1 }, DC: { pen, w: 4, tick: 1 } }, a: [] };
    default: return { s: {}, a: [] };
  }
}
export function specFig(f: Form, ks: readonly [string, Pen][], alt: string, prev?: Scene | null, fill?: Pen): Scene {
  const g = pgF(f),
    s: Deco = {},
    a: AngSpec[] = [];
  for (const [k, pen] of ks) {
    const m = markS(k, g, pen);
    for (const [i, d] of Object.entries(m.s)) s[i] = { ...s[i], ...d };
    for (const x of m.a) if (!a.some((y) => y.id === x.id)) a.push(x);
  }
  if (s.AO) delete s.AC;
  if (s.BO) delete s.BD;
  const o = ks.some(([k]) => ['dl', 'oo', 'dp'].includes(k));
  return pgFig(g, { h: 206, s, angs: a, o, fill, alt }, prev);
}
/** 四角形の仲間分けの図。hot は光らせる所、pick は印をつける所 */
export function venn(o: { hot?: string[]; dot?: Shape | 'sq'; dim?: boolean; pen?: Record<string, Pen> } = {}): Scene {
  const hot = new Set(o.hot ?? []),
    pen = (k: string, d: Pen): Pen => o.pen?.[k] ?? d,
    dim = (k: string): number => (hot.size && !hot.has(k) ? 0.55 : 1);
  const els: El[] = [
    box('pa', 6, 8, 315, 186, { pen: pen('pa', 'g'), fill: hot.has('pa') ? 0.16 : 0.05, w: 2.4, o: dim('pa'), ...(hot.has('pa') ? { hot: true } : {}) }),
    circ('re', at(118, 112), 100, { ry: 64, pen: pen('re', 'a'), fill: hot.has('re') ? 0.24 : 0.09, w: 2.4, o: dim('re') }),
    circ('rh', at(209, 112), 100, { ry: 64, pen: pen('rh', 'c'), fill: hot.has('rh') ? 0.24 : 0.09, w: 2.4, o: dim('rh') }),
    txt('tpa', at(163, 25), '"平行四辺形"', { size: 15, bold: true, pen: pen('pa', 'k') }),
    txt('tre', at(66, 112), '"長方形"', { size: 15, bold: true, pen: pen('re', 'a') }),
    txt('trh', at(262, 112), '"ひし形"', { size: 15, bold: true, pen: pen('rh', 'c') }),
    txt('tsq', at(163.5, 112), '"正方形"', { size: 15, bold: true, pen: pen('sq', 'd') }),
    txt('nre', at(76, 132), '"角が直角"', { size: 11.5, pen: 'k', o: 0.8 }),
    txt('nrh', at(251, 132), '"辺が等しい"', { size: 11.5, pen: 'k', o: 0.8 }),
  ];
  if (hot.has('sq')) els.splice(3, 0, circ('sq', at(163.5, 112), 33, { ry: 24, pen: pen('sq', 'd'), fill: 0.3, w: 2 }));
  return paper(els, 202, `四角形の仲間分けの図。平行四辺形の中に、長方形とひし形があり、その重なった所が正方形${o.hot?.length ? `。${o.hot.map((k) => SN[k as Shape]).join('と')}に色がついている` : ''}`);
}
/** 条件から形が決まるわけ（条件ごと） */
const ANGLE_WHY: Why['blocks'] = [{ lines: [eq('∠A=∠C', '∠B=∠D', '、'), eq('∠A+∠B', '180°')], note: '平行四辺形の角の性質と合わせると、1つの角で、残りがぜんぶ決まる' }];
function whyCk(k: Exclude<Ck, 'x0'>, from: Shape | 'sq', next: Shape | 'sq'): Why {
  const c = CK[k];
  if (c.r === 'n') return why('なぜ、何も変わらないの？', '**平行四辺形なら、いつも成り立っている** ことだから。', [{ lines: [eq('AB', 'DC'), eq('AD', 'BC')], note: '向かい合う辺は、はじめから等しい' }], '新しい形にするには、平行四辺形では **まだ言えていない** ことを加える。');
  const F = (t: number): Scene => specFig(mixF(FORM[from], FORM[next], t), t === 1 ? [[k, 'e']] : [], next === from ? SN[from] : `${SN[from]}が、${SN[next]}に変わる図`);
  const block: Why['blocks'] =
    k === 'a90' || k === 'ab'
      ? ANGLE_WHY
      : k === 'dl' || k === 'oo'
        ? [{ lines: [say('$△ABC$ と $△DCB$ で、'), eq('AB', 'DC'), eq('AC', 'DB'), say('$BC$ は共通')], note: '3組の辺がそれぞれ等しいから、合同。$∠ABC=∠DCB$ で、和が $180°$ なので $90°$ ずつ' }]
        : k === 'sd'
          ? [{ lines: [eq('AB=DC', 'AD=BC', '、'), eq('AB', 'BC')], note: '2つを合わせると、4つの辺がぜんぶ等しい' }]
          : k === 'dp'
            ? [{ lines: [say('$△OAB$ と $△OCB$ で、'), eq('OA', 'OC'), eq('∠AOB=∠COB', '90°'), say('$OB$ は共通')], note: '2組の辺とその間の角が等しいから、合同。$AB=CB$ になる' }]
            : [{ lines: [eq('∠ABD=∠CBD', '∠ADB', '='), eq('AB', 'AD', '→')], note: '2つの角が等しい三角形は、二等辺三角形' }];
  return why(c.r === 'r' ? 'なぜ、4つの角が等しいと言えるの？' : 'なぜ、4つの辺が等しいと言えるの？', c.r === 'r' ? '平行四辺形では、向かい合う角はもう等しい。**となり合う角も等しい** と言えれば、4つがつながる。' : '平行四辺形では、向かい合う辺はもう等しい。**となり合う辺も等しい** と言えれば、4つがつながる。', [next === from ? { fig: F(1), note: `${SN[from]}では、はじめから成り立っている` } : { play: [F(0), F(1)], note: `${SN[from]}を、「${c.say}」になるように動かした` }, ...block], k === 'dl' || k === 'oo' ? '対角線が等しい四角形は、台形にもある。**平行四辺形であること** が、先に分かっているから言える。' : k === 'dp' ? '対角線が垂直な四角形は、たこ形にもある。**平行四辺形であること** が、先に分かっているから言える。' : c.r === 'r' ? '長方形の定義は「4つの **角** が等しい」。辺の話ではない。' : 'ひし形の定義は「4つの **辺** が等しい」。角の話ではない。');
}
const DEFN: Record<Shape | 'sq', string> = { pa: '2組の向かい合う辺がそれぞれ平行な四角形', re: '4つの **角** がすべて等しい四角形', rh: '4つの **辺** がすべて等しい四角形', sq: '4つの角も、4つの辺も、すべて等しい四角形' };
export const spec: Sub<SpecP> = {
  kind: {
    k: 'spec',
    name: '特別な形になる条件',
    group: G_SPEC,
    sub: '条件を加えると、何になる？',
    form: '{a} ABCD（対角線の交点は O）に、\n{b}\n{c} を加えると？',
    f: [],
    o: [
      { name: 'はじめの形', items: (['pa', 're', 'rh'] as const).map((k) => ({ v: k, t: SN[k] })) },
      { name: '加える条件1', items: (Object.keys(CK) as (keyof typeof CK)[]).map((k) => ({ v: k, t: CK[k].t })) },
      { name: '加える条件2', items: [{ v: 'x0', t: '（1つだけ）' }, ...(Object.keys(CK) as (keyof typeof CK)[]).map((k) => ({ v: k as string, t: `と ${CK[k].t}` }))] },
    ],
    ex: [vals('spec', [], ['pa', 'a90', 'x0']), vals('spec', [], ['pa', 'dp', 'x0']), vals('spec', [], ['pa', 'dl', 'dp']), vals('spec', [], ['re', 'sd', 'x0']), vals('spec', [], ['pa', 'op', 'x0'])],
    note: '加えた条件で、辺や角がどう決まるかを見る',
  },
  read(v) {
    const s = rOpt(v, 0, ['pa', 're', 'rh'] as const),
      ks = Object.keys(CK) as (keyof typeof CK)[],
      x = rOpt(v, 1, ks),
      y = rOpt(v, 2, ['x0', ...ks] as const);
    if (x === y) throw new UserError('同じ条件が2つあります。べつの条件か、「（1つだけ）」をえらんでください');
    return { s, c: y === 'x0' ? [x] : [x, y] };
  },
  fig: (p) => specFig(FORM[resultOf(p.s, p.c)], p.c.map((c, i) => [c, i ? 'c' : 'a'] as [string, Pen]), `${SN[p.s]} ABCD に、条件を加えた図`),
  text: (p) => `${SN[p.s]}に ${p.c.map((c) => CK[c].t).join(' と ')} を加えると？`,
  ask: (p) => ({ text: `${SN[p.s]} $ABCD$（対角線の交点は $O$）に、${p.c.map((c) => M(CK[c].m)).join(' と ')} という条件を加えると、どんな四角形になる？\nいちばんくわしい名前で答えよう。` }),
  start: () => 'どんな四角形になるかを決める',
  solve(p) {
    const b = steps();
    let now: Shape | 'sq' = p.s,
      form = FORM[now];
    const has: [string, Pen][] = p.s === 'pa' ? [] : [[p.s, 'b']];
    let last = specFig(form, has, `${SN[p.s]} ABCD`);
    b.start(say(`${SN[p.s]}：${DEFN[p.s]}`), { label: 'はじめの形', goal: 'どんな四角形になるかを決める', desc: p.s === 'pa' ? '平行四辺形だから、向かい合う辺・角は等しく、対角線はまん中で交わる。ここまでは、もう分かっている' : `${SN[p.s]}も、平行四辺形の仲間。平行四辺形の性質は、ぜんぶ使える`, fig: last });
    p.c.forEach((c, i) => {
      const next = resultOf(p.s, p.c.slice(0, i + 1)),
        from = form,
        to = FORM[next],
        pen: Pen = i ? 'c' : 'a',
        marks: [string, Pen][] = [...has, [c, pen]],
        known = next === now;
      /* 形の名前は、あとの問いの答えなので、読み上げの文でも言わない */
      const alt = `四角形 ABCD に、${M(CK[c].m).replace(/\$/g, '')} の条件を加えた図`;
      const s0 = last;
      last = specFig(to, marks, alt, s0);
      const what = CK[c].r === 'n' ? '新しく分かることは、何も無い' : known ? `**${CK[c].r === 'r' ? '角' : '辺'}** のことは、もう言えている` : CK[c].r === 'r' ? '4つの **角** がすべて等しい' : '4つの **辺** がすべて等しい';
      b.add([say(`加える：$#${pen}{${CK[c].m}}$`), say(`→ ${what}`)], {
        label: i ? '2つめの条件を加える' : '条件を加える',
        goal: '加えた条件で、何が決まるかを見る',
        desc: known && CK[c].r !== 'n' ? `${SN[now]}では、${CK[c].say}ことが、はじめから成り立っている。形は変わらない` : CK[c].d,
        fig: last,
        ...(known ? {} : { tween: (t: number): Scene => specFig(mixF(from, to, Math.min(1, t * 1.15)), t > 0.86 ? marks : has, alt), ms: 2400 }),
        quiz: choose(`$${CK[c].m}$ を加えると、新しく何が言える？`, what, [['4つの **角** がすべて等しい', now === 're' || now === 'sq' ? 'それは、この条件を加える前から、もう言えていたことだよ' : CK[c].r === 'n' ? '向かい合う辺の話から、角の大きさは決まるかな？' : 'かたむいたままでも、この条件は成り立つよ。角は決まるかな？'], ['4つの **辺** がすべて等しい', now === 'rh' || now === 'sq' ? 'それは、この条件を加える前から、もう言えていたことだよ' : CK[c].r === 'n' ? '$AB$ と $DC$ は向かい合う辺。となり合う辺は、どうかな？' : 'たてと横の長さがちがう形でも、この条件は成り立つよ。辺は決まるかな？'], ['新しく分かることは、何も無い', `${SN[now]}なら、いつも成り立つことかな？ 図でたしかめよう`]]),
        why: whyCk(c, now, next),
      });
      has.push([c, pen]);
      if (next !== now && (next === 're' || next === 'rh')) has.push([next, 'b']);
      if (next === 'sq') has.push(['re', 'b'], ['rh', 'b']);
      now = next;
      form = to;
    });
    const end = resultOf(p.s, p.c);
    const others = (['pa', 're', 'rh', 'sq'] as const).filter((x) => x !== end);
    const inn: Record<Shape | 'sq', string> = { pa: 'まだ、角も辺も、特別ではないね。加わったことが無ければ、名前は変わらないよ', re: '4つの角は、すべて等しくなっているかな？ 辺のほうも、わすれずにたしかめよう', rh: '4つの辺は、すべて等しくなっているかな？ 角のほうも、わすれずにたしかめよう', sq: '正方形と言うには、**角も辺も** 両方いるよ' };
    b.add([say(`4つの角：${end === 're' || end === 'sq' ? '**すべて等しい**' : '決まらない'}`), say(`4つの辺：${end === 'rh' || end === 'sq' ? '**すべて等しい**' : '決まらない'}`), say(`→ **${SN[end]}**`)], {
      label: '名前を決める',
      goal: '角と辺の、どちらが決まったかで名前を決める',
      desc: `${SN[end]}は、${DEFN[end]}`,
      fig: specFig(form, end === 'pa' ? [] : end === 'sq' ? [['re', 'd'], ['rh', 'd']] : [[end, 'd']], `${SN[end]} ABCD`, last, 'b'),
      quiz: choose('どんな四角形になった？', SN[end], others.map((x): [string, string] => [SN[x], x === 'pa' ? '平行四辺形でもあるけれど、もっとくわしい名前で言えるよ' : inn[x]]).slice(0, 3)),
      why: why('長方形・ひし形・正方形は、どんな仲間？', 'どれも **平行四辺形の特別なもの**。角が特別か、辺が特別かで、名前がちがう。', [{ fig: venn({ hot: [end] }), note: `${SN[end]}は、この場所` }], '正方形は、長方形でもあり、ひし形でもある。2つが重なった所にいる。'),
    });
    return b.done({ answer: end === 'pa' ? '**平行四辺形** のまま（特別な形にはならない）' : `**${SN[end]}** になる`, check: end === 'pa' ? '加えた条件は、どんな平行四辺形でも成り立つ。だから、かたむきも辺の長さも、自由に変えられる。' : end === 'sq' ? '角が直角なので、対角線の長さが等しい。辺が等しいので、対角線は垂直に交わる。両方の性質がそろっている。' : end === 're' ? '長方形なら、対角線の長さは等しいはず。図でも $AC$ と $BD$ は同じ長さになっている。たてと横の長さは、ちがっていてよい。' : 'ひし形なら、対角線は垂直に交わるはず。図でも、$AC⊥BD$ になっている。角は、直角でなくてよい。', doneGoal: '名前が決まった' });
  },
  make(t, lv) {
    const R = ['a90', 'dl', 'ab', 'oo'],
      Hh = ['sd', 'dp', 'bi'];
    const h = t.pick(lv >= 4 ? [2, 3] : [0, 1, 2, 2, 3, 4]);
    if (h === 0) return vals('spec', [], ['pa', t.pick(R), 'x0']);
    if (h === 1) return vals('spec', [], ['pa', t.pick(Hh), 'x0']);
    if (h === 2) return vals('spec', [], t.chance(0.5) ? ['pa', t.pick(R), t.pick(Hh)] : ['pa', t.pick(Hh), t.pick(R)]);
    if (h === 3) return t.chance(0.5) ? vals('spec', [], ['re', t.pick(Hh), 'x0']) : vals('spec', [], ['rh', t.pick(R), 'x0']);
    return vals('spec', [], ['pa', 'op', t.pick(['x0', 'a90', 'sd'])]);
  },
};

/* ================= 四角形の仲間分け ================= */

type Yk = Shape | 'sq' | 'side' | 'angl' | 'dlen' | 'dper' | 'dmid';
export const HAS: Record<Shape | 'sq', Yk[]> = {
  pa: ['pa', 'dmid'],
  re: ['pa', 'dmid', 're', 'angl', 'dlen'],
  rh: ['pa', 'dmid', 'rh', 'side', 'dper'],
  sq: ['pa', 'dmid', 're', 'angl', 'dlen', 'rh', 'side', 'dper', 'sq'],
};
const YT: Record<Yk, string> = { pa: '平行四辺形である', re: '長方形である', rh: 'ひし形である', sq: '正方形である', side: '4つの辺が等しい', angl: '4つの角が等しい', dlen: '対角線の長さが等しい', dper: '対角線が垂直に交わる', dmid: '対角線がそれぞれの中点で交わる' };
/** そのことがらが、いつも成り立つ所（図で光らせる） */
const AREA: Record<Yk, (Shape | 'sq')[]> = { pa: ['pa'], dmid: ['pa'], re: ['re'], angl: ['re'], dlen: ['re'], rh: ['rh'], side: ['rh'], dper: ['rh'], sq: ['sq'] };
const diaFigs = (x: Shape | 'sq'): Scene => {
  const ks: [string, Pen][] = [];
  if (x === 're' || x === 'sq') ks.push(['re', 'a'], ['dl', 'a']);
  if (x === 'rh' || x === 'sq') ks.push(['rh', 'c'], ['dp', 'c']);
  if (x === 'pa') ks.push(['dl', 'g']);
  return specFig(FORM[x], ks, `${SN[x]} ABCD と、2本の対角線`);
};
interface KinP {
  x: Shape | 'sq';
  y: Yk;
}
const YS: Yk[] = ['re', 'rh', 'sq', 'pa', 'side', 'angl', 'dlen', 'dper', 'dmid'];
export const kin: Sub<KinP> = {
  kind: {
    k: 'kin',
    name: '仲間分けと対角線',
    group: G_SPEC,
    sub: '正方形は、長方形といえる？',
    form: '{a} は、いつも\n{b}　といえる？',
    f: [],
    o: [
      { name: '四角形', items: (['sq', 're', 'rh', 'pa'] as const).map((k) => ({ v: k, t: SN[k] })) },
      { name: 'ことがら', items: YS.map((k) => ({ v: k, t: YT[k] })) },
    ],
    ex: [vals('kin', [], ['sq', 're']), vals('kin', [], ['pa', 'sq']), vals('kin', [], ['rh', 'dper']), vals('kin', [], ['re', 'dper'])],
  },
  read(v) {
    const x = rOpt(v, 0, ['pa', 're', 'rh', 'sq'] as const),
      y = rOpt(v, 1, YS);
    if (x === (y as string)) throw new UserError('左と右が、同じ形です。べつのものをえらんでください');
    return { x, y };
  },
  fig: () => venn(),
  text: (p) => `${SN[p.x]}は、いつも「${YT[p.y]}」といえる？`,
  ask: (p) => ({ text: `${SN[p.x]}は、いつも「**${YT[p.y]}**」といえる？` }),
  start: () => 'いつもいえるかを、仲間分けから考える',
  solve(p): KitSolution {
    const b = steps(),
      ok = HAS[p.x].includes(p.y),
      ar = AREA[p.y][0];
    const isShape = ['pa', 're', 'rh', 'sq'].includes(p.y);
    b.start(say(`${SN[p.x]} → 「${YT[p.y]}」？`), { label: '調べること', goal: 'いつもいえるかを、仲間分けから考える', desc: 'この図は、四角形の仲間分け。**内がわにあるほど、特別な形**', fig: venn() });
    b.add(say(`${SN[p.x]}：${DEFN[p.x]}`), {
      label: 'はじめの形をたしかめる',
      goal: `${SN[p.x]}の、言葉の約束を思い出す`,
      desc: p.x === 'sq' ? '正方形は、長方形とひし形が **重なった所** にいる' : p.x === 'pa' ? '平行四辺形は、いちばん外がわ。長方形もひし形も、この中にいる' : `${SN[p.x]}は、平行四辺形の中の、${p.x === 're' ? '**角**' : '**辺**'} が特別なもの`,
      fig: venn({ hot: [p.x] }),
      quiz: choose(`${SN[p.x]} の **定義** は、どれ？`, DEFN[p.x], (['re', 'rh', 'sq', 'pa'] as const).filter((k) => k !== p.x).map((k): [string, string] => [DEFN[k], `それは、${SN[k]}の定義だよ`])),
      why: why('なぜ、どれも平行四辺形の仲間なの？', '長方形は2組の **角** が、ひし形は2組の **辺** が、それぞれ等しい。だから、平行四辺形になるための条件に当てはまる。', [{ lines: [say('長方形：$∠A=∠C$、$∠B=∠D$ → 2組の向かい合う角が等しい'), say('ひし形：$AB=DC$、$AD=BC$ → 2組の向かい合う辺が等しい')] }], '仲間だから、**平行四辺形の性質は、ぜんぶ** 使える。'),
    });
    const area = `「${YT[p.y]}」が成り立つ所`;
    b.add(say(isShape ? `${SN[p.y as Shape]}は、色のついた所` : `${area}：**${ar === 'pa' ? '平行四辺形ぜんぶ' : ar === 're' ? '長方形の中' : 'ひし形の中'}**`), {
      label: 'ことがらの場所を見る',
      goal: 'いつも成り立つのは、どこの形かを見る',
      desc: p.y === 'dlen' ? '対角線の長さが等しいのは、**長方形** の性質' : p.y === 'dper' ? '対角線が垂直に交わるのは、**ひし形** の性質' : p.y === 'dmid' ? '対角線がまん中で交わるのは、**平行四辺形** の性質。仲間はみんな成り立つ' : p.y === 'angl' ? '4つの角が等しい四角形が、**長方形**' : p.y === 'side' ? '4つの辺が等しい四角形が、**ひし形**' : `${SN[p.y as Shape]}は、${DEFN[p.y as Shape]}`,
      fig: venn({ hot: [ar] }),
      quiz: isShape ? undefined : choose(`「${YT[p.y]}」は、どの四角形の性質？`, ar === 'pa' ? '平行四辺形（仲間ぜんぶ）' : SN[ar], [...(ar !== 're' ? [['長方形', p.y === 'dmid' ? '長方形でも成り立つけれど、もっと広く、仲間ぜんぶで成り立つよ' : '長方形は、角が特別。となり合う辺は、等しいとはかぎらないよ'] as [string, string]] : []), ...(ar !== 'rh' ? [['ひし形', p.y === 'dmid' ? 'ひし形でも成り立つけれど、もっと広く、仲間ぜんぶで成り立つよ' : 'ひし形は、辺が特別。角は、直角とはかぎらないよ'] as [string, string]] : []), ...(ar !== 'pa' ? [['平行四辺形（仲間ぜんぶ）', 'かたむいて、横に長い平行四辺形でも、成り立つかな？'] as [string, string]] : [])]),
      why: isShape ? whyVenn() : whyDiaProp(p.y),
    });
    const other = isShape ? (p.y as Shape) : ar;
    b.add(say(ok ? `${SN[p.x]}は、**その中に入っている**` : `${SN[p.x]}には、**外にはみ出すもの** がある`), {
      label: ok ? '中に入っている' : 'はみ出している',
      goal: '中にすっかり入っているかを見る',
      desc: ok ? `${SN[p.x]}は、どれも色のついた所の中。だから、**いつも** いえる` : `${SN[p.x]}の中には、${p.x === 'pa' ? 'ふつうの平行四辺形のように、' : ''}${other === 're' ? '角が直角でないもの' : other === 'rh' ? '辺の長さがちがうもの' : p.x === 're' ? 'たてと横の長さがちがうもの' : p.x === 'rh' ? '角が直角でないもの' : '角や辺が特別でないもの'}がある`,
      fig: ok ? venn({ hot: [p.x, ar], pen: { [p.x]: 'e' } }) : venn({ hot: [p.x], pen: { [p.x]: 'e' } }),
      quiz: choose(`${SN[p.x]}は、いつも「${YT[p.y]}」といえる？`, ok ? 'いえる' : 'いえるとはかぎらない', [[ok ? 'いえるとはかぎらない' : 'いえる', ok ? `図で、${SN[p.x]}が、どこに入っているかを見よう` : `色のついた所の外にいる${SN[p.x]}は、無いかな？`]]),
      why: ok ? why('なぜ、「いつも」といえるの？', '中にいるものは、**外がわの形の性質を、ぜんぶもっている** から。', [{ fig: diaFigs(p.x), note: `${SN[p.x]}の性質` }], `逆に「${isShape ? `${SN[p.y as Shape]}は、いつも${SN[p.x]}` : `${YT[p.y]}四角形は、いつも${SN[p.x]}`.replace('である四角形', '四角形')}」とは、かぎらない。`) : why('なぜ、「いえない」と分かるの？', '成り立たない例（**反例**）が、1つあればよい。', [{ fig: diaFigs(p.x), note: `この${SN[p.x]}は、${isShape ? `${SN[p.y as Shape]}ではない` : `「${YT[p.y]}」が成り立っていない`}` }], '「成り立つものもある」と、「いつも成り立つ」は、ちがう。'),
    });
    return b.done({
      answer: ok ? `いつも **いえる**` : `いえるとは **かぎらない**`,
      check: ok ? `${SN[p.x]}の定義は「${DEFN[p.x].replace(/\*\*/g, '')}」。${isShape ? `これは、${SN[p.y as Shape]}の定義「${DEFN[p.y as Shape].replace(/\*\*/g, '')}」${p.y === 'pa' ? 'になるための条件に当てはまる' : 'にも当てはまっている'}。` : `「${YT[p.y]}」は、図の中でも成り立っている。`}` : `反例：${p.x === 're' ? 'たて $2$ cm、横 $5$ cm の長方形' : p.x === 'rh' ? '1辺 $4$ cm、角が $60°$ と $120°$ のひし形' : '辺が $3$ cm と $5$ cm、角が $60°$ と $120°$ の平行四辺形'}。${p.x === 're' ? '4つの辺は等しくないし、対角線も垂直ではない。' : p.x === 'rh' ? '角は直角ではないし、2本の対角線の長さもちがう。' : '角は直角ではないし、4つの辺も等しくない。'}`,
      doneGoal: '仲間分けができた',
    });
  },
  make(t) {
    const x = t.pick(['sq', 're', 'rh', 'pa'] as const);
    return vals('kin', [], [x, t.pick(YS.filter((y) => y !== x && !(x === 'pa' && y === 'dmid' && t.chance(0.5))))]);
  },
};
const whyVenn = (): Why => why('なぜ、このような図になるの？', '**条件がふえるほど、当てはまる形はへっていく**。だから、特別な形ほど内がわになる。', [{ play: [venn({ hot: ['pa'] }), venn({ hot: ['re'] }), venn({ hot: ['rh'] }), venn({ hot: ['sq'] })], note: '角の条件で長方形、辺の条件でひし形、両方で正方形' }], '「正方形は長方形である」は正しい。「長方形は正方形である」は、正しいとはかぎらない。');
const whyDiaProp = (y: Yk): Why =>
  y === 'dlen'
    ? why('なぜ、長方形の対角線は等しいの？', '$△ABC$ と $△DCB$ が **合同** になるから。', [{ fig: diaFigs('re') }, { lines: [eq('AB', 'DC'), eq('∠ABC=∠DCB', '90°'), say('$BC$ は共通')], note: '2組の辺とその間の角がそれぞれ等しい。だから、対応する辺で $AC=DB$' }], '**長さ** が等しいのが長方形、**垂直** なのがひし形。逆に覚えないように。')
    : y === 'dper'
      ? why('なぜ、ひし形の対角線は垂直なの？', '$△ABO$ と $△ADO$ が **合同** になるから。', [{ fig: diaFigs('rh') }, { lines: [eq('AB', 'AD'), eq('BO', 'DO'), say('$AO$ は共通')], note: '3組の辺がそれぞれ等しい。$∠AOB=∠AOD$ で、たすと一直線の $180°$ だから、$90°$ ずつ' }], '**垂直** なのがひし形、**長さ** が等しいのが長方形。逆に覚えないように。')
      : y === 'dmid'
        ? whyDia(66)
        : y === 'angl'
          ? why('長方形の角は、なぜ 90° なの？', '四角形の内角の和は $360°$。4つがぜんぶ等しいから、1つは4等分した大きさ。', [{ lines: [eq('360°÷4', '90°')] }, { fig: diaFigs('re') }], '長方形の定義は「4つの **角** が等しい」。「たてと横の長さがちがう」は、定義に入っていない。')
          : why('ひし形は、なぜ「辺」なの？', '**4つの辺がすべて等しい四角形** を、ひし形という。言葉の約束（定義）。', [{ fig: diaFigs('rh') }], '「ななめにかたむいている」は、定義に入っていない。正方形も、4つの辺が等しいので、ひし形の仲間。');
