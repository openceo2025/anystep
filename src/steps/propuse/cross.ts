/* グラフの交点。
 *   cross  … y＝ax と y＝b/x の交点を求める　crossa … 一方の式と交点の x 座標から、もう一方の式
 *   crossp … 交点の座標から、2つの式と、もう1つの交点
 * 色の約束：比例の直線＝a 青、反比例の曲線＝d 紫、点＝e 赤、x のもの＝b だいだい、y のもの＝c 緑。 */
import { Q, qadd, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { isScaleNum } from '../../figure/funcfig.ts';
import type { Plane } from '../../figure/graph.ts';
import { fitPlane, nameCurve, nameLine, ptTag } from '../../figure/planefit.ts';
import { BASE_W, dotp, sceneHeight, transform, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Kind, Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { mWidth, mx } from '../../math/m.ts';
import { coefMx, pMx } from '../../math/num.ts';
import { F, num, T, type Mod } from './base.ts';

export type Pt = readonly [Rat, Rat];
export const P = (p: Pt): P2 => [num(p[0]), num(p[1])];
/** 座標の記法 */
export const pm = (p: Pt): string => `(${F(p[0])}", "${F(p[1])})`;
export const pTxt = (p: Pt): string => `(${T(F(p[0]))}, ${T(F(p[1]))})`;
export const neg = (p: Pt): Pt => [qneg(p[0]), qneg(p[1])];
/** 比例・反比例の式の右辺 */
export const pr = (a: Rat): string => coefMx(a, 'x');
export const hy = (k: Rat): string => (k.n < 0 ? `-[${F(qneg(k))}/x]` : `[${F(k)}/x]`);

export const LINE: Pen = 'a',
  HYP: Pen = 'd';

/** 数を読む。0 と、大きすぎる数・こまかすぎる数は断る */
export function rK(v: Vals, i: number, k: Kind, o: { int?: boolean; max?: number } = {}): Rat {
  const q = rNum(v.f[i], k.f[i].name, { nz: true, ...(o.int ? { int: true } : {}), min: -(o.max ?? 500), max: o.max ?? 500 });
  if (q.d > 20) throw new UserError(`${k.f[i].name}の分母が大きすぎます。20 までの数にしてください`);
  return q;
}
export function fits(...ps: Pt[]): void {
  for (const p of ps) for (const q of p) if (Math.abs(num(q)) > 200 || q.d > 60) throw new UserError('点の座標が、図にかけない数になります。もう少し小さい、きりのよい数にしてください');
}

/** 座標平面。式の名札は、点の名前（hold でわたす）をよけて置く。手ごとに場所が変わらないように、よけるものは、はじめに決めておく */
/** 線や点が上を通る目もりの数字を、かくす（「−10」に曲線が重なると、読めない） */
function underLine(s: Scene): Scene {
  const Tr = transform(s, BASE_W, sceneHeight(s, BASE_W)),
    boxes = new Map<string, [number, number, number, number]>();
  for (const e of s.els)
    if (e.k === 'txt' && isScaleNum(e.id) && /\d/.test(e.v)) {
      const w = (mWidth(mx(e.v)) * (e.size ?? 15)) / 2,
        x = Tr.x(e.p) + (e.dx ?? 0) + (e.anchor === 'l' ? w : e.anchor === 'r' ? -w : 0),
        y = Tr.y(e.p) + (e.dy ?? 0);
      boxes.set(e.id, [x - w, x + w, y - 4.5, y + 4.5]);
    }
  const hide = new Set<string>();
  const hit = (x: number, y: number, r: number): void => boxes.forEach(([a, b, c, d], id) => x > a - r && x < b + r && y > c - r && y < d + r && hide.add(id));
  const walk = (p: P2, q: P2): void => {
    const [x0, y0, x1, y1] = [Tr.x(p), Tr.y(p), Tr.x(q), Tr.y(q)],
      n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3));
    for (let i = 0; i <= n; i++) hit(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 0.5);
  };
  for (const e of s.els) {
    if (e.o === 0 || e.id.startsWith('ax')) continue;
    if (e.k === 'dot') hit(Tr.x(e.p), Tr.y(e.p), (e.r ?? 4) - 1);
    else if (e.k === 'seg') walk(e.a, e.b);
    else if (e.k === 'poly' && e.open) for (let i = 1; i < e.p.length; i++) walk(e.p[i - 1], e.p[i]);
  }
  return hide.size ? { ...s, els: s.els.filter((e) => !hide.has(e.id)) } : s;
}
export class Cv {
  readonly g: Plane;
  readonly curves: { id: string; els: El[]; name: (v: string, avoid: El[]) => El[] }[] = [];
  private held: El[] = [];
  constructor(pts: readonly P2[], o: { h?: number; least?: number } = {}) {
    this.g = fitPlane(pts, { h: o.h ?? 236, least: o.least ?? 4 });
  }
  line(id: string, a: number, pen: Pen): this {
    this.curves.push({ id, els: this.g.line(id, a, 0, { pen }), name: (v, avoid) => nameLine(this.g, `${id}n`, { a, b: 0 }, v, { pen, avoid }) });
    return this;
  }
  /** pos：x > 0 の曲線だけ */
  hyper(id: string, k: number, pen: Pen, pos = false): this {
    const els = this.g.hyper(id, k, { pen, n: 120, ...(pos ? { from: 0 } : {}) });
    this.curves.push({ id, els, name: (v, avoid) => nameCurve(this.g, `${id}n`, els, v, { pen, avoid }) });
    return this;
  }
  /** この問題で出てくる、点の名前や目もりの数。式の名札は、これをよける */
  hold(els: () => readonly El[], guide: readonly El[] = []): this {
    this.held = [...guide];
    this.held = [...guide, ...els()];
    return this;
  }
  all(): El[] {
    return this.curves.flatMap((c) => c.els);
  }
  /** names：グラフの名札（id → 記法）。only に無いグラフは出さない。nums: false で、目もりの数字をかくす（答えが先に見えないように） */
  scene(els: readonly El[], alt: string, o: { names?: Record<string, string>; only?: readonly string[]; nums?: boolean } = {}): Scene {
    const cs = this.curves.filter((c) => !o.only || o.only.includes(c.id));
    const nm: El[] = [];
    for (const c of cs) {
      const v = o.names?.[c.id];
      if (v) nm.push(...c.name(v, [...this.all(), ...this.held, ...nm]));
    }
    const s = underLine(this.g.scene([...cs.flatMap((c) => c.els), ...els, ...nm], alt));
    return o.nums === false ? { ...s, els: s.els.filter((e) => !(isScaleNum(e.id) && e.k === 'txt' && /\d/.test(e.v))) } : s;
  }
  /** 点と名前 */
  pt(id: string, p: Pt, v: string, o: { pen?: Pen; hot?: boolean; avoid?: readonly El[] } = {}): El[] {
    const pen = o.pen ?? 'e';
    return [dotp(id, P(p), { pen, r: 6, ...(o.hot ? { hot: true } : {}) }), ...(v ? [ptTag(this.g, `${id}t`, P(p), v, { avoid: [...this.all(), ...this.held.filter((e) => e.id.startsWith('gd')), ...(o.avoid ?? [])], pen, size: 15, bold: true, box: true })] : [])];
  }
  guide(p: Pt, x?: string, y?: string, id = 'gd'): El[] {
    return this.g.guide(id, P(p), { ...(x !== undefined ? { x } : {}), ...(y !== undefined ? { y } : {}), px: 'b', py: 'c' });
  }
}
/** 点がどちらのグラフの上にもある、という説明 */
const whyMeet = (C: Cv, A: Pt, line: string, hyp: string, show = true): Why =>
  why('交点は、何を表す点？', '**2つのグラフの、どちらの上にもある点**。だから、その座標は、どちらの式にも合う。', [
    {
      play: [C.scene(C.pt('A', A, '"A"', { hot: true }), '比例の直線の上の点A', { only: ['l'], nums: show }), C.scene(C.pt('A', A, '"A"', { hot: true }), '反比例の曲線の上の点A', { only: ['h'], nums: show }), C.scene(C.pt('A', A, '"A"', { hot: true }), '2つのグラフが交わる点A', { nums: show })],
      note: `点A は $${line}$ の上にも、$${hyp}$ の上にもある`,
      ms: 1300,
    },
  ]);

const num1 = (name: string): Kind['f'][number] => ({ name, keys: ['frac'], ops: '-.', size: 's' });

/* ---- cross ---- */

/** 同じ数を2回かけて q になる正の数。無ければ null */
export function half2(q: Rat): Rat | null {
  if (q.n <= 0) return null;
  const n = Math.round(Math.sqrt(q.n)),
    d = Math.round(Math.sqrt(q.d));
  return n * n === q.n && d * d === q.d ? Q(n, d) : null;
}
interface Cross {
  k: 'cross';
  a: Rat;
  b: Rat;
  r: Rat | null;
}
const crossK: Kind = {
  k: 'cross',
  name: '2つのグラフの交点',
  group: 'グラフの交点',
  sub: '比例と反比例のグラフの交点',
  form: 'y＝{0}x と y＝{1}/x の\nグラフの交点は？',
  f: [num1('比例の比例定数'), num1('反比例の比例定数')],
  ex: [vals('cross', [2, 8]), vals('cross', ['-3', '-12']), vals('cross', ['[1/2]', 18]), vals('cross', [2, '-8'])],
  note: '$y=-[12/x]$ のときは、2つめに $-12$ を入れる',
};
export const crossM: Mod<Cross> = {
  kind: crossK,
  read(v) {
    const a = rK(v, 0, crossK),
      b = rK(v, 1, crossK),
      q = qdiv(b, a);
    if (q.n < 0) return { k: 'cross', a, b, r: null };
    const r = half2(q);
    if (!r) throw new UserError(`交点の x 座標は「2回かけて ${T(F(q))} になる数」ですが、中1までに習う数では書けません。y＝2x と y＝8/x のように、きれいになる数にしてください`);
    fits([r, qmul(a, r)]);
    return { k: 'cross', a, b, r };
  },
  text: (p) => `y＝${T(pr(p.a))} と y＝${T(hy(p.b))} のグラフの交点`,
  ask: (p) => ({ text: '次の2つのグラフの交点の座標を、ぜんぶ求めよう。', lines: [ctr(`y=${pr(p.a)}`, { tag: '①' }), ctr(`y=${hy(p.b)}`, { tag: '②' })] }),
  start: () => '2つのグラフの交点を求める',
  solve(p) {
    const { a, b, r } = p,
      s = steps(),
      l = `y=${pr(a)}`,
      h = `y=${hy(b)}`,
      names = { l, h };
    const head = [ctr(`y=#a{${pr(a)}}`, { tag: '①' }), ctr(`y=#d{${hy(b)}}`, { tag: '②' })];
    if (!r) {
      const x = Math.max(1, Math.round(Math.sqrt(Math.abs(num(b) / num(a))))),
        C = new Cv([[x, num(a) * x], [-x, -num(a) * x], [x, num(b) / x], [-x, -num(b) / x]]).line('l', num(a), LINE).hyper('h', num(b), HYP);
      const [q1, q2] = a.n > 0 ? ['右上と左下', '左上と右下'] : ['左上と右下', '右上と左下'];
      s.start(head, { label: '2つの式', goal: '2つのグラフの交点を求める', desc: '比例定数の符号を見くらべよう', fig: C.scene([], '座標平面', { only: [] }) });
      s.add(say(`① の直線は**${q1}**、② の曲線は**${q2}**`), {
        label: 'グラフの場所を見る',
        goal: 'それぞれのグラフが、どこを通るかを見る',
        desc: '比例定数が正なら右上と左下、負なら左上と右下を通る',
        fig: C.scene([], '直線と曲線が、ちがう部分を通る', { names, nums: false }),
        why: why('通る場所は、どうして分かるの？', '$x$ と $y$ の**符号が同じ**なら右上か左下、**ちがう**なら左上か右下。', [{ lines: [ctr(`①"："x=1" のとき "y=${F(a)}`), ctr(`②"："x=1" のとき "y=${F(b)}`)], note: '$x$ が同じ正の数でも、$y$ の符号がちがう' }]),
      });
      s.add(say('どちらの上にもある点は、**無い**'), { label: '交わるかを決める', goal: '交点があるかどうかを決める', desc: '通る部分がちがうので、どこまでのばしても出会わない', fresh: true, quiz: choose('この2つのグラフは、交わる？', '交わらない', [['1つの点で交わる', '2つのグラフは、同じ部分を通っているかな'], ['2つの点で交わる', '比例定数の符号が同じときは、2つの点で交わるよ。今回は？']]), why: why('原点では、交わらないの？', '比例のグラフは原点を通るけれど、**反比例のグラフは原点を通らない**。$x=0$ では、わり算ができないから。', [{ lines: ctr(`[${F(b)}/0]" は、計算できない"`) }]) });
      return s.done({ answer: '交点は**無い**', check: `① では $x$ と $y$ をかけると${a.n > 0 ? '正' : '負'}の数、② では $xy=${F(b)}$ で${b.n > 0 ? '正' : '負'}の数。同じ点は無い！`, doneGoal: '交わらないことが分かった！' });
    }
    const A: Pt = [r, qmul(a, r)],
      B = neg(A),
      sq = qdiv(b, a),
      C = new Cv([P(A), P(B)]).line('l', num(a), LINE).hyper('h', num(b), HYP);
    C.hold(() => [...C.pt('A', A, `"A"${pm(A)}`), ...C.pt('B', B, `"B"${pm(B)}`)], C.guide(A, F(A[0]), F(A[1])));
    s.start(head, { label: '2つの式', goal: '2つのグラフの交点を求める', desc: '①は原点を通る直線、②はなめらかな曲線', fig: C.scene([], '直線と双曲線。2か所で交わる', { names, nums: false }) });
    s.add(ctr(`#a{${pr(a)}}=#d{${hy(b)}}`), {
      label: '交点の式をつくる',
      goal: '交点の座標が、どんな数かを式にする',
      desc: '交点では、①の $y$ と②の $y$ が等しい',
      fresh: true,
      fig: C.scene([...C.pt('A', A, '"A"', { hot: true }), ...C.pt('B', B, '"B"', { hot: true })], '交点Aと交点B', { nums: false }),
      why: whyMeet(C, A, l, h, false),
      quiz: choose('交点の座標は、どんな数？', '①と②の、どちらの式にも合う', [['①の式だけに合う', '交点は、②のグラフの上にもあるよ'], ['$y$ が $0$ になる', 'それは、$x$ 軸の上の点だよ'], ['$x$ と $y$ が等しい', 'いつも等しいとはかぎらないよ']]),
    });
    s.group({ label: 'x×x の形にする', goal: '$x$ を2回かけた数がいくつになるかを求める', desc: `両辺に $x$ をかけてから、$${F(a)}$ でわると、$x×x=${F(sq)}$` });
    s.step(ctr(`#a{${pr(a)}}×x=${F(b)}`), { label: '両辺にxをかける', desc: '分母の $x$ をなくすために、両辺に $x$ をかける', why: why('両辺にxをかけてもいいの？', '等しいものに同じ数をかけても、等しいまま。$x$ は $0$ ではないので、かけてよい。', [{ lines: ctr(`${hy(b)}×x=${F(b)}`), note: '分母の $x$ と、かけた $x$ が約分される' }]) });
    s.step(ctr(`x×x=#e{${F(sq)}}`), { label: '係数でわる', desc: `両辺を $${F(a)}$ でわる。$${F(b)}÷${pMx(a)}=${F(sq)}$` });
    s.add([ctr(`x=${F(r)}", "x=${F(qneg(r))}`)], {
      label: 'xを見つける',
      goal: `2回かけて $${F(sq)}$ になる数をさがす`,
      desc: `$${F(r)}×${F(r)}=${F(sq)}$、$(${F(qneg(r))})×(${F(qneg(r))})=${F(sq)}$。正の数と負の数の、2つある`,
      fresh: true,
      quiz: choose(`$x×x=${F(sq)}$ になる $x$ は？`, `$${F(r)}$ と $${F(qneg(r))}$`, [
        [`$${F(r)}$ だけ`, '負の数を2回かけても、正の数になるよ'],
        !qeq(qdiv(sq, Q(2)), r) && [`$${F(qdiv(sq, Q(2)))}$ だけ`, '2でわるのではなく、同じ数を2回かけるよ'],
        [`$${F(qneg(r))}$ だけ`, '正の数でも、ためしてみよう'],
      ]),
      why: why('なぜ、交点が2つあるの？', '比例のグラフも反比例のグラフも、**原点について対称**。だから、交点も反対がわにもう1つある。', [{ play: [C.scene(C.pt('A', A, '"A"', { hot: true }), '交点A', { nums: false }), C.scene([...C.pt('A', A, '"A"'), ...C.g.line('ab', num(a), 0, { from: Math.min(-num(r), num(r)), to: Math.max(-num(r), num(r)), pen: 'e' }), ...C.pt('B', B, '"B"', { hot: true })], '原点の反対がわにある交点B', { nums: false })], note: '原点を中心に、半回転させると重なる', ms: 1400 }]),
    });
    s.group({
      label: 'y座標を求める',
      goal: 'それぞれの $x$ を、①の式に入れる',
      desc: `$x=${F(r)}$ のとき $y=${F(A[1])}$、$x=${F(B[0])}$ のとき $y=${F(B[1])}$`,
      quiz: chooseVal(`$x=${F(r)}$ のときの $y$ は？`, `$${F(A[1])}$`, [A[1].n < 0 && [`$${F(qneg(A[1]))}$`, '符号を、もう一度たしかめよう'], [`$${F(qadd(a, r))}$`, `$${pr(a)}$ は、$${F(a)}×x$ のこと。たすのではないよ`], [`$${F(qdiv(r, a))}$`, 'わるのではなく、比例定数をかけるよ'], [`$${F(sq)}$`, 'それは、$x×x$ の値だよ']]),
    });
    s.step(eq('#c{y}', `${F(a)}×#b{${pMx(r)}}=#c{${F(A[1])}}`), { label: 'Aのy座標', desc: `①に $x=${F(r)}$ を入れる`, fresh: true, fig: C.scene([...C.guide(A, F(A[0]), F(A[1])), ...C.pt('A', A, `"A"${pm(A)}`, { hot: true }), ...C.pt('B', B, '"B"')], `点A ${pTxt(A)}`) });
    s.step(eq('#c{y}', `${F(a)}×#b{${pMx(B[0])}}=#c{${F(B[1])}}`), { label: 'Bのy座標', desc: `①に $x=${F(B[0])}$ を入れる。A と、符号が両方とも反対になる`, fresh: true, fig: C.scene([...C.pt('A', A, `"A"${pm(A)}`), ...C.pt('B', B, `"B"${pm(B)}`, { hot: true })], `点A ${pTxt(A)} と点B ${pTxt(B)}`), why: why('②の式に入れても、同じになる？', '交点は、どちらのグラフの上にもある。だから、**②に入れても、同じ $y$** になる。', [{ lines: [ctr(`②"："${F(b)}÷${pMx(r)}=${F(A[1])}`), ctr(`②"："${F(b)}÷${pMx(B[0])}=${F(B[1])}`)] }]) });
    return s.done({ answer: `$${pm(A)}$ と $${pm(B)}$`, check: `②でもたしかめる。$${F(r)}×${pMx(A[1])}=${F(b)}$、$(${F(B[0])})×${pMx(B[1])}=${F(b)}$。どちらも $xy=${F(b)}$ に合う！`, doneGoal: '交点が、2つとも分かった！' });
  },
};

/* ---- crossa ---- */

interface CrossA {
  k: 'crossa';
  /** 分かっているのは比例の式か */
  pro: boolean;
  c: Rat;
  A: Pt;
  other: Rat;
}
const crossaK: Kind = {
  k: 'crossa',
  name: '交点から式',
  group: 'グラフの交点',
  sub: '交点の x 座標から、もう一方の式',
  form: '比例と反比例のグラフが点Aで交わる。\n{a}の比例定数は {0}、\n点A の x 座標は {1}。\nもう一方の式は？',
  f: [num1('分かっている比例定数'), num1('点A の x 座標')],
  o: [{ name: '分かっている式', items: [{ v: 'p', t: '比例 y＝ax' }, { v: 'h', t: '反比例 y＝a/x' }] }],
  ex: [vals('crossa', [2, 3], ['p']), vals('crossa', [12, '-4'], ['h']), vals('crossa', ['-[2/3]', 6], ['p'])],
};
/** 交点の y 座標を求める手 */
export function stepY(b: Builder, C: Cv, A: Pt, form: string, sub: string, only: string[], names: Record<string, string>, wrong: Rat[]): void {
  b.group({
    label: '点Aのy座標を求める',
    goal: '式の分かっているグラフから、点A の座標を決める',
    desc: `$${form}$ に $x=${F(A[0])}$ を入れると、$y=${F(A[1])}$`,
    quiz: chooseVal('点A の $y$ 座標は？', `$${F(A[1])}$`, [...wrong.map((w): [string, string] => [`$${F(w)}$`, '式の $x$ の所に入れて、もう一度計算しよう']), (A[0].n < 0 || A[1].n < 0) && [`$${F(qneg(A[1]))}$`, '符号を、もう一度たしかめよう'], [`$${F(A[0])}$`, 'それは $x$ 座標だよ']]),
  });
  b.step(eq('#c{y}', sub), { label: 'xに代入する', desc: `点A は $${form}$ の上にある。$x$ の所に $${F(A[0])}$ を入れる`, fresh: true, fig: C.scene([...C.guide(A, F(A[0]), ''), ...C.pt('A', A, '"A"', { hot: true })], `点Aの x 座標は ${T(F(A[0]))}`, { only, names }) });
  b.step(eq('#c{y}', `#c{${F(A[1])}}`), { label: '計算する', desc: `点A の座標は $${pm(A)}$`, fig: C.scene([...C.guide(A, F(A[0]), F(A[1])), ...C.pt('A', A, `"A"${pm(A)}`, { hot: true })], `点A ${pTxt(A)}`, { only, names }) });
}
export const crossaM: Mod<CrossA> = {
  kind: crossaK,
  read(v) {
    const pro = rOpt(v, 0, ['p', 'h'] as const) === 'p',
      c = rK(v, 0, crossaK),
      x = rK(v, 1, crossaK, { max: 60 }),
      y = pro ? qmul(c, x) : qdiv(c, x),
      A: Pt = [x, y];
    fits(A);
    return { k: 'crossa', pro, c, A, other: pro ? qmul(x, y) : qdiv(y, x) };
  },
  text: (p) => `${p.pro ? `y＝${T(pr(p.c))} と反比例` : `y＝${T(hy(p.c))} と比例`}のグラフの交点の x 座標が ${T(F(p.A[0]))}`,
  ask: (p) => ({ text: `${p.pro ? '比例' : '反比例'} $y=${p.pro ? pr(p.c) : hy(p.c)}$ のグラフと、${p.pro ? '反比例 $y=[a/x]$' : '比例 $y=ax$'} のグラフが、点A で交わっている。点A の $x$ 座標が $${F(p.A[0])}$ のとき、$a$ の値を求めて、${p.pro ? '反比例' : '比例'}の式を書こう。` }),
  start: () => 'もう一方のグラフの式を求める',
  solve(p) {
    const { pro, c, A, other } = p,
      b = steps(),
      [x, y] = A,
      form = `y=${pro ? pr(c) : hy(c)}`,
      un = pro ? 'y=[a/x]' : 'y=ax',
      res = `y=${pro ? hy(other) : pr(other)}`,
      C = new Cv([P(A), P(neg(A))]).line('l', num(pro ? c : other), LINE).hyper('h', num(pro ? other : c), HYP),
      only = [pro ? 'l' : 'h'],
      n0 = { [pro ? 'l' : 'h']: form },
      n1 = { l: pro ? form : un, h: pro ? un : form };
    C.hold(() => [...C.pt('A', A, `"A"${pm(A)}`), ...C.pt('A', A, '"A"')], C.guide(A, F(x), F(y)));
    b.start([ctr(form), ctr(un)], { label: '2つの式', goal: 'もう一方のグラフの式を求める', desc: '$a$ が分かれば、式が決まる。手がかりは、交点A', fig: C.scene([], '2つのグラフと、その交点', { names: n1, nums: false }) });
    stepY(b, C, A, form, pro ? `${F(c)}×#b{${pMx(x)}}` : `${F(c)}÷#b{${pMx(x)}}`, only, n0, pro ? [qdiv(c, x)] : [qmul(c, x)]);
    b.add(say(`点A $${pm(A)}$ は、$${un}$ の上にも**ある**`), {
      label: '交点の意味を使う',
      goal: '点A を、もう一方の式につなげる',
      desc: '交点は、2つのグラフの、どちらの上にもある',
      fresh: true,
      fig: C.scene([...C.guide(A, F(x), F(y)), ...C.pt('A', A, `"A"${pm(A)}`, { hot: true })], `2つのグラフが点A ${pTxt(A)} で交わる`),
      why: whyMeet(C, A, form, un),
      quiz: choose('次に、点A の座標をどう使う？', `$${un}$ に入れる`, [[`$${form}$ に、もう一度入れる`, 'その式は、もう分かっているよ。知りたいのは？'], ['座標の数をたす', 'たしても、$a$ は出てこないよ']]),
    });
    b.group({
      label: 'aを求める',
      goal: `$${un}$ の $a$ を求める`,
      desc: pro ? `反比例では $a=xy$。$a=${F(x)}×${pMx(y)}=${F(other)}$` : `比例では $a=y÷x$。$a=${F(y)}÷${pMx(x)}=${F(other)}$`,
      quiz: chooseVal('$a$ を求める計算は？', pro ? `$${F(x)}×${pMx(y)}$` : `$${F(y)}÷${pMx(x)}$`, [
        pro ? [`$${F(y)}÷${pMx(x)}$`, 'それは比例のとき。反比例で一定なのは、積だよ'] : [`$${F(x)}×${pMx(y)}$`, 'それは反比例のとき。比例で一定なのは、商だよ'],
        /* 座標が 1 や −1 だと、ほかの答えと同じ値になる */
        (pro || Math.abs(num(y)) !== 1) && Math.abs(num(x)) !== Math.abs(num(y)) && [`$${F(x)}÷${pMx(y)}$`, 'わる数と、わられる数を見直そう'],
        [`$${F(x)}+${pMx(y)}$`, 'たし算では、比例定数は出せないよ'],
      ]),
    });
    b.step(eq(`#c{${F(y)}}`, pro ? `[a/#b{${F(x)}}]` : `a×#b{${pMx(x)}}`), { label: '座標を代入する', desc: `$${un}$ に、$x=${F(x)}$、$y=${F(y)}$ を入れる`, fresh: true });
    b.step(eq('#d{a}', pro ? `#b{${F(x)}}×#c{${pMx(y)}}` : `#c{${F(y)}}÷#b{${pMx(x)}}`), { label: pro ? '両辺に同じ数をかける' : '両辺を、同じ数でわる', desc: pro ? `両辺に $${F(x)}$ をかける` : `両辺を $${F(x)}$ でわる` });
    b.step(eq('#d{a}', `#d{${F(other)}}`), { label: '計算する', desc: `比例定数は $${F(other)}$`, why: why(pro ? 'なぜ、かけるの？' : 'なぜ、わるの？', pro ? '反比例では、グラフのどの点でも **$x×y$ が比例定数**になる。' : '比例では、グラフのどの点でも **$y÷x$ が比例定数**になる。', [{ lines: ctr(pro ? `xy=a` : `[y/x]=a`), note: `点A だけでなく、どの点でも $${F(other)}$ になる` }]) });
    b.add(eq('y', pro ? `#d{${hy(other)}}` : `#a{${pr(other)}}`), { label: '式を書く', goal: '求めた $a$ を、式に入れる', desc: `$a=${F(other)}$ なので、$${res}$`, fresh: true, fig: C.scene(C.pt('A', A, `"A"${pm(A)}`), `${T(res)} のグラフ`, { names: { l: pro ? form : res, h: pro ? res : form } }) });
    return b.done({ answer: `$a=${F(other)}$、$${res}$`, check: pro ? `$x=${F(x)}$ を入れると $${F(other)}÷${pMx(x)}=${F(y)}$。点A の $y$ 座標と同じ！` : `$x=${F(x)}$ を入れると $${F(other)}×${pMx(x)}=${F(y)}$。点A の $y$ 座標と同じ！`, doneGoal: 'もう一方の式が分かった！' });
  },
};

/* ---- crossp ---- */

interface CrossP {
  k: 'crossp';
  A: Pt;
}
const crosspK: Kind = {
  k: 'crossp',
  name: '交点から2つの式',
  group: 'グラフの交点',
  sub: '座標から2つの式と、もう1つの交点',
  form: '比例と反比例のグラフが、\n点A（{0}，{1}）で交わる。\n2つの式と、もう1つの交点Bは？',
  f: [num1('A の x 座標'), num1('A の y 座標')],
  ex: [vals('crossp', [2, 6]), vals('crossp', ['-4', 2]), vals('crossp', [6, 4])],
};
export const crosspM: Mod<CrossP> = {
  kind: crosspK,
  read(v) {
    const A: Pt = [rK(v, 0, crosspK, { max: 200 }), rK(v, 1, crosspK, { max: 200 })];
    fits(A);
    return { k: 'crossp', A };
  },
  text: (p) => `比例と反比例のグラフが A${pTxt(p.A)} で交わるときの2つの式`,
  ask: (p) => ({ text: `比例と反比例のグラフが、2点 A、B で交わっている。点A の座標が $${pm(p.A)}$ のとき、2つのグラフの式と、点B の座標を求めよう。` }),
  start: () => '2つの式と、点Bの座標を求める',
  solve({ A }) {
    const b = steps(),
      [x, y] = A,
      a = qdiv(y, x),
      k = qmul(x, y),
      B = neg(A),
      l = `y=${pr(a)}`,
      h = `y=${hy(k)}`,
      C = new Cv([P(A), P(B)]).line('l', num(a), LINE).hyper('h', num(k), HYP),
      At = `"A"${pm(A)}`;
    C.hold(() => [...C.pt('A', A, At), ...C.pt('B', B, `"B"${pm(B)}`)], C.guide(A, F(x), F(y)));
    b.start([ctr('y=#a{ax}'), ctr('y=#d{[b/x]}')], { label: '2つの式をおく', goal: '2つの式と、点Bの座標を求める', desc: '比例定数がちがうので、比例のほうを $a$、反比例のほうを $b$ とする', fig: C.scene([...C.guide(A, F(x), F(y)), ...C.pt('A', A, At)], `点A ${pTxt(A)} で交わる2つのグラフ`, { names: { l: 'y=ax', h: 'y=[b/x]' } }) });
    b.group({ label: '比例の式を求める', goal: '点A を通る比例の式をつくる', desc: `$a=${F(y)}÷${pMx(x)}=${F(a)}$ だから、$${l}$`, quiz: chooseVal('比例の、比例定数 $a$ は？', `$${F(a)}$`, [[`$${F(k)}$`, 'かけるのは反比例のとき。比例は $a=y÷x$ だよ'], [`$${F(qdiv(x, y))}$`, 'わる数と、わられる数が逆だよ'], (x.n < 0 || y.n < 0) && [`$${F(qneg(a))}$`, '符号を、もう一度たしかめよう'], [`$${F(qadd(y, qneg(x)))}$`, 'ひくのではなく、わるよ']]) });
    b.step(eq(`#c{${F(y)}}`, `a×#b{${pMx(x)}}`), { label: 'Aの座標を入れる', desc: `点A は $y=ax$ の上にあるから、$x=${F(x)}$、$y=${F(y)}$ を入れる`, fresh: true, fig: C.scene([...C.guide(A, F(x), F(y)), ...C.pt('A', A, At, { hot: true })], '比例の直線が点Aを通る', { only: ['l'], names: { l: 'y=ax' } }), why: whyMeet(C, A, 'y=ax', 'y=[b/x]') });
    b.step(eq('a', `#c{${F(y)}}÷#b{${pMx(x)}}=#a{${F(a)}}`), { label: 'aを求める', desc: `両辺を $${F(x)}$ でわる` });
    b.step(eq('y', `#a{${pr(a)}}`), { label: '比例の式', desc: `比例の式は $${l}$`, fresh: true, fig: C.scene(C.pt('A', A, At), `${T(l)} のグラフ`, { only: ['l'], names: { l } }) });
    b.group({ label: '反比例の式を求める', goal: '点A を通る反比例の式をつくる', desc: `$b=${F(x)}×${pMx(y)}=${F(k)}$ だから、$${h}$`, quiz: chooseVal('反比例の、比例定数 $b$ は？', `$${F(k)}$`, [[`$${F(a)}$`, 'わるのは比例のとき。反比例は $b=xy$ だよ'], (x.n < 0 || y.n < 0) && [`$${F(qneg(k))}$`, '符号を、もう一度たしかめよう'], [`$${F(Q(x.n * y.d + y.n * x.d, x.d * y.d))}$`, 'たすのではなく、かけるよ']]) });
    b.step(eq(`#c{${F(y)}}`, `[b/#b{${F(x)}}]`), { label: 'Aの座標を入れる', desc: `点A は $y=[b/x]$ の上にもある`, fresh: true, fig: C.scene([...C.guide(A, F(x), F(y)), ...C.pt('A', A, At, { hot: true })], '反比例の曲線が点Aを通る', { only: ['h'], names: { h: 'y=[b/x]' } }) });
    b.step(eq('b', `#b{${F(x)}}×#c{${pMx(y)}}=#d{${F(k)}}`), { label: 'bを求める', desc: `両辺に $${F(x)}$ をかける`, why: why('比例と反比例で、計算がちがうのは？', '比例は**商** $y÷x$、反比例は**積** $x×y$ が、いつも同じだから。', [{ lines: [ctr(`"比例："${F(y)}÷${pMx(x)}=${F(a)}`), ctr(`"反比例："${F(x)}×${pMx(y)}=${F(k)}`)], note: '同じ点A から、2つの比例定数が出る' }]) });
    b.step(eq('y', `#d{${hy(k)}}`), { label: '反比例の式', desc: `反比例の式は $${h}$`, fresh: true, fig: C.scene(C.pt('A', A, At), `${T(l)} と ${T(h)} のグラフ`, { names: { l, h } }) });
    b.add(ctr(`"B"#e{${pm(B)}}`), {
      label: 'もう1つの交点',
      goal: '点B の座標を求める',
      desc: '2つのグラフは、どちらも原点について対称。だから、A の座標の符号を、両方とも反対にする',
      fresh: true,
      fig: C.scene([...C.pt('A', A, At), ...C.pt('B', B, `"B"${pm(B)}`, { hot: true })], `点B ${pTxt(B)}`),
      why: why('なぜ、符号を反対にすればよいの？', '原点を中心に**半回転させると、どちらのグラフも自分自身に重なる**。だから、A を半回転させた点が B。', [{ play: [C.scene(C.pt('A', A, '"A"'), '点A'), C.scene([...C.pt('A', A, '"A"'), ...C.g.line('ab', num(a), 0, { from: Math.min(P(A)[0], P(B)[0]), to: Math.max(P(A)[0], P(B)[0]), pen: 'e' }), ...C.pt('B', B, '"B"', { hot: true })], '原点をはさんで反対がわの点B')], note: 'A から原点を通って、同じ長さだけ進んだ所が B', ms: 1500 }], '符号を片方だけ変えると、軸について対称な点になってしまう。'),
      quiz: choose('点B の座標は？', `$${pm(B)}$`, [[`$${pm([B[0], A[1]])}$`, 'それは、$y$ 軸について対称な点だよ'], [`$${pm([A[0], B[1]])}$`, 'それは、$x$ 軸について対称な点だよ'], [`$${pm([A[1], A[0]])}$`, '$x$ と $y$ を入れかえるのではないよ']]),
    });
    return b.done({ answer: `$${l}$、$${h}$、$"B"${pm(B)}$`, check: `点B の座標を入れる。$${F(a)}×${pMx(B[0])}=${F(B[1])}$、$${F(k)}÷${pMx(B[0])}=${F(B[1])}$。どちらの式にも合う！`, doneGoal: '式も、もう1つの交点も分かった！' });
  },
};
export const CROSSES: Mod[] = [crossM, crossaM, crosspM];
