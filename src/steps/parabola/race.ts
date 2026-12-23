/* 利用：グラフで追いつく時間を読む。
 *   race  … 動きだす電車（y＝ax²）と、一定の速さのバス。追いつくのは何秒後か
 *   gap   … 同時に出発して、何秒後に何 m はなれているか
 *   baton … リレーのバトンパス（前の走者が近づいてきたら走りだす）
 *   coast … はじめは y＝ax²、とちゅうから一定の速さ（ジェットコースターなど）
 * 図は、上に道（2つの物）、下にグラフ。同じ時刻で、同時に動く。 */
import { Q0, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, boxAt, paper } from '../../figure/chart.ts';
import { Board, clearScale, isScaleNum } from '../../figure/funcfig.ts';
import { dotp, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import { Quad, quadOf } from '../../kit/quad.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, qnum, sMx } from '../../math/num.ts';
import { alt, altSq, checkSize, ctr, decOf, eq, fOf, num, okNum, rSq, sqMx, sqPen, subLine, yAt, yNg, type Mod, type Sq } from './core.ts';
import { baseOf, firstQuad } from './movefig.ts';

/** 道と、2つの物と、グラフ */
export class RaceFig {
  readonly B: Board;
  readonly g: ReturnType<typeof firstQuad>;
  readonly X: number;
  readonly Y: number;
  readonly q: Sq;
  readonly v: number;
  readonly h: number;
  readonly na: string;
  readonly nb: string;
  constructor(q: Sq, v: number, h: number, X: number, na: string, nb: string) {
    this.q = q;
    this.v = v;
    this.h = h;
    this.X = X;
    this.na = na;
    this.nb = nb;
    this.Y = Math.max(fOf(q)(X), v * X + h, 1e-6);
    this.g = firstQuad(X, this.Y);
    this.B = new Board(this.g, { x: 40, y: 72, w: 268, h: 142 });
  }
  fa(x: number): number {
    return fOf(this.q)(x);
  }
  fb(x: number): number {
    return this.v * x + this.h;
  }
  scene(o: { t?: number; a?: boolean; b?: boolean; on?: readonly El[]; over?: readonly El[] }, al: string): Scene {
    const { t = 0, a = true, b = true } = o;
    /* うしろから来る走者（h < 0）は、出発の線より左に置く */
    const lo = Math.min(0, this.h),
      max = this.Y * 1.02,
      W = 230 / (max - lo),
      L = 46 - lo * W;
    const mover = (id: string, y: number, m: number, n: string, pen: Pen): El[] => {
      const x = L + m * W,
        from = id === 'tb' && lo < 0 ? 46 : L;
      return [seg(`${id}r`, at(14, y + 9), at(318, y + 9), { pen: 'g', w: 1.5, enter: 'none' }), seg(`${id}l`, at(from, y + 9), at(Math.max(x, from + 0.01), y + 9), { pen, w: 4 }), boxAt(`${id}b`, x - 30, y - 8, 30, 16, { pen, fill: 0.3, w: 1.6 }), txt(`${id}n`, at(x - 15, y), n, { size: 11.5, bold: true, pen })];
    };
    const els: El[] = [...mover('ta', 12, this.fa(t), this.na, 'a'), ...mover('tb', 40, this.fb(t), this.nb, 'b'), seg('st', at(L, 0), at(L, 52), { pen: 'k', dash: true, w: 1.2 }), ...baseOf(this.B)];
    const X1 = this.X * 1.12;
    if (a) els.push(...this.B.put([this.g.fn('ga', (x) => this.fa(x), { pen: 'a', from: 0, to: X1 })]));
    if (b) els.push(...this.B.put([this.g.fn('gb', (x) => this.fb(x), { pen: 'b', from: Math.max(0, this.v ? -this.h / this.v : 0), to: X1 })]));
    const now: El[] = t > 0 ? [...(a ? [dotp('da', [t, this.fa(t)] as P2, { pen: 'a', r: 5 })] : []), ...(b && this.fb(t) >= 0 ? [dotp('db', [t, this.fb(t)] as P2, { pen: 'b', r: 5 })] : [])] : [];
    els.push(...clearScale(this.B.put([...(o.on ?? []), ...now])));
    return paper([...els, ...(o.over ?? [])], 234, al, isScaleNum);
  }
}
const lin = (v: Rat, h: Rat, dec: boolean): string => coefMx(v, 'x', true, dec) + (h.n ? sMx(h, dec) : '');
const whyMeet = (F: RaceFig, t: number, na: string, nb: string): Why =>
  why('交わる点は、何を表すの？', '交わる点では、**時間も距離も同じ**。つまり、2つが同じ時刻に、同じ場所にいる ＝ 追いついた所。', [{ play: [0.5, 0.8, 1].map((k) => F.scene({ t: t * k }, `${na}と${nb}の、${k === 1 ? '追いついた' : 'とちゅうの'}ときの場所とグラフ`)), note: '上の道で横にならんだとき、下のグラフの2つの点が重なる' }], 'グラフの上下のはなれ方は、道の上の前後のはなれ方を表しているよ。');

/* ---- 追いつく（race・baton） ---- */

interface RaceP {
  k: 'race' | 'baton';
  q: Sq;
  /** 一定の速さ・はじめの差（前にいるなら正） */
  v: Rat;
  h: Rat;
  /** はじめの差が「○秒前に通過」で与えられたとき、その秒数 */
  early: Rat | null;
}
function solveRace(p: RaceP): ReturnType<Mod<RaceP>['solve']> {
  const { q, v, h, early } = p,
    baton = p.k === 'baton',
    N = num(q.dec),
    b = steps();
  const R = quadOf(q.a, qneg(v), qneg(h)),
    na = baton ? '次' : '電車',
    nb = baton ? '前' : 'バス',
    NA = baton ? '次の走者' : '電車',
    NB = baton ? '前の走者' : 'バス';
  /* baton は、はじめて並ぶ（小さいほう）。race は、正のほう */
  const pos = R.nums.map((n, i) => ({ n, s: R.xs[i] })).filter((z) => z.n > 1e-9);
  const hit = pos[0] ?? null;
  const X = hit ? hit.n : (2 * qnum(v)) / (2 * qnum(q.a));
  const F = new RaceFig(q, qnum(v), qnum(h), X * (baton ? 1.25 : 1), na, nb);
  const Ls = lin(v, h, q.dec);
  b.start(eq('y', sqPen(q)), { label: `${NA}の式`, goal: `${NB}の進み方も、式で表す`, desc: `$x$ は${NA}が出てからの時間（秒）、$y$ は${baton ? '次の走者がスタートした所' : '駅'}からの距離（m）。${NA}は、だんだん速くなる`, fig: F.scene({ t: 0, b: false }, `${NA}と${NB}の道と、${NA}のグラフ`) });
  const quizLine = chooseVal(`${NB}の、距離 $y$ を表す式は？`, `$y=${Ls}$`, [
    h.n !== 0 && [`$y=${coefMx(v, 'x', true, q.dec)}$`, early ? `${NA}が出るとき、${NB}はもう先へ進んでいるよ` : `$x=0$ のとき、${NB}はどこにいるかな`],
    h.n !== 0 && [`$y=${lin(v, qneg(h), q.dec)}$`, `$x=0$ のとき、${NB}は${h.n > 0 ? '前' : 'うしろ'}にいるよ`],
    early && !qeq(early, h) && [`$y=${lin(v, early, q.dec)}$`, `$${N(early)}$ は秒。その間に進んだ**距離**をたそう`],
    [`$y=${coefMx(v, 'x^2', true, q.dec)}$`, `${NB}の速さは、変わらないよ`],
    h.n === 0 && [`$y=x+${N(v)}$`, '距離は、速さ×時間だよ'],
  ]);
  if (early) {
    b.group({ label: `${NB}の式をつくる`, goal: `出発のずれを、式に入れる`, desc: `${NB}は $x$ 秒後には、$${N(early)}+x$ 秒ぶん進んでいる`, quiz: quizLine });
    b.step(ctr(`${N(v)}×${N(early)}=${N(h)}`), { label: '先に進んだ距離', desc: `${NA}が出るとき、${NB}はもう $${N(h)}$ m 先にいる`, fig: F.scene({ t: 0, b: false }, `${NB}が ${alt(N(h))} m 先にいる`), fresh: true });
    b.step(eq('y', `#b{${Ls}}`), { label: '式にする', desc: '一定の速さなので、グラフは直線になる', fig: F.scene({ t: 0 }, `${NA}の曲線と、${NB}の直線`), fresh: true, why: whyLine(NB, N(v)) });
  } else
    b.add(eq('y', `#b{${Ls}}`), { label: `${NB}の式をつくる`, goal: `一定の速さで進む${NB}を、式で表す`, desc: h.n ? `秒速 $${N(v)}$ m で進む。$x=0$ のとき、$${N(h.n < 0 ? qneg(h) : h)}$ m ${h.n > 0 ? '前' : '手前（うしろ）'}にいる` : `秒速 $${N(v)}$ m だから、$x$ 秒で $${N(v)}×x$ m 進む`, fig: F.scene({ t: 0 }, `${NA}の曲線と、${NB}の直線`), fresh: true, why: whyLine(NB, N(v)), quiz: quizLine });
  b.add(say(hit ? `グラフの**交点**が、${baton ? 'ならぶ' : '追いつく'}所` : '2つのグラフは**交わらない**'), {
    label: 'グラフの意味を読む',
    goal: `${baton ? 'ならぶ' : '追いつく'}のは、グラフのどこかを考える`,
    desc: hit ? '交点では、時間も距離も同じになる' : `${NB}は、${NA}に追いつけない`,
    fig: F.scene({ t: hit ? X : X * 0.9 }, hit ? '2つのグラフが交わった所' : '2つのグラフは交わらない'),
    tween: (t) => F.scene({ t: (hit ? X : X * 0.9) * t }, '2つが同時に動く'),
    ms: 2200,
    fresh: true,
    why: whyMeet(F, X, NA, NB),
    ...(hit ? { quiz: choose(`${baton ? 'ならぶ' : '追いつく'}のは、グラフのどこ？`, '2つのグラフの交点（原点いがい）', [['グラフが、いちばん高い所', '「同じ時刻に、同じ場所」なのは、どこかな'], [`$x$ 軸と交わる所`, '$x$ 軸の上は、距離が $0$ の所だよ'], ['2つのグラフが、いちばんはなれた所', 'たてにはなれているほど、道の上でもはなれているよ']]).map((z) => (h.n ? { ...z, ok: '2つのグラフの交点' } : z)) } : {}),
  });
  const Eq = new Quad(sqMx(q), Ls);
  b.add(Eq.line(), { label: '方程式をつくる', goal: '2つの $y$ が等しい、という式にする', desc: `$y=${sqMx(q)}$ と $y=${Ls}$ の、$y$ が同じになる $x$ を求める`, fresh: true, quiz: chooseVal('どの方程式になる？', `$${sqMx(q)}=${Ls}$`, [h.n !== 0 && [`$${sqMx(q)}=${coefMx(v, 'x', true, q.dec)}$`, 'はじめのはなれ方が、入っていないよ'], [`$${sqMx(q)}=${N(v)}$`, '右がわも、**距離**にそろえよう'], [`$${sqMx(q)}+${Ls}=0$`, '「同じ場所」だから、2つを等号で結ぶよ']]) });
  Eq.solve(b, { fold: '方程式を解く', goal: '$x$ を求める' });
  if (!hit) return b.done({ answer: '**追いつけない**', check: `方程式を解くと、√ の中が負の数になる。交わる点が無い、というグラフのようすと合っている。`, doneGoal: '追いつけないことが分かった！' });
  const others = R.xs.filter((s) => s !== hit.s);
  b.add(ctr(`x=${hit.s}`), {
    label: 'あてはまる x をえらぶ',
    goal: '場面に合う答えをえらぶ',
    desc: baton && pos.length > 1 ? `はじめてならぶのは、小さいほうの $x=${hit.s}$` : !others.length ? `答えは1つ。$x=${hit.s}$ で、ちょうど1回だけならぶ` : !h.n ? '$x=0$ は、出発したとき。追いつくのは、そのあと' : `時間は正の数。だから $x=${hit.s}$`,
    fig: F.scene({ t: hit.n, on: [seg('mx', [hit.n, 0], [hit.n, F.fa(hit.n)], { pen: 'd', dash: true, w: 1.8 }), txt('mt', [hit.n, 0], hit.s, { pen: 'd', dy: -13, dx: -6, anchor: 'r', bold: true, size: 14, box: true })] }, `x が ${alt(hit.s)} の所で交わる`),
    fresh: true,
    why: why('なぜ、答えをえらぶの？', '方程式の答えは2つ出ても、**場面に合うか**を確かめないといけない。', [{ lines: ctr(`"方程式の解："x=${R.xs.join('"、"x=')}`), note: baton && pos.length > 1 ? 'バトンをわたすのは、はじめてならんだとき' : !others.length ? 'この問題では、解が1つだけ' : !h.n ? '$x=0$ は、いっしょに出発した所' : '負の数は、出発する前の時間になってしまう' }]),
    ...(others.length ? { quiz: choose('答えになるのは、どれ？', `$x=${hit.s}$`, [[`$x=${others[0]}$`, baton && pos.length > 1 ? 'バトンは、はじめてならんだときにわたすよ' : !h.n ? 'それは、出発した時刻だよ' : '時間が負の数になることは、あるかな'], [`$x=${R.xs[0]}$ と $x=${R.xs[1]}$ の両方`, '問題の場面に合うかどうかを、1つずつ見よう']]) } : {}),
  });
  const exact = !hit.s.includes('√');
  const xq = exact ? [Q0].concat(R.kind === 'two' ? [qsub(R.p, R.c), qadd(R.p, R.c)] : [R.p]).find((z) => Math.abs(qnum(z) - hit.n) < 1e-9)! : null;
  const D = xq ? N(yAt(q, xq)) : null;
  return b.done({ answer: `$${hit.s}$ 秒後${D ? `（$${D}'m'$ 進んだ所）` : `（およそ $${hit.n.toFixed(1)}$ 秒後）`}`, check: D ? `$${hit.s}$ 秒後、${NA}は $${D}$ m、${NB}は $${N(v)}×${hit.s}${h.n ? sMx(h, q.dec) : ''}=${D}$ m。同じ場所にいる。` : `$x$ がおよそ $${hit.n.toFixed(1)}$ のとき、2つの距離は、どちらもおよそ $${F.fa(hit.n).toFixed(1)}$ m になる。`, doneGoal: baton ? 'ならぶ時間が分かった！' : '追いつく時間が分かった！' });
}
const whyLine = (n: string, v: string): Why => why('なぜ、こちらは直線なの？', `${n}は**一定の速さ**で進むので、1秒ごとに進む距離がいつも同じ。だから、まっすぐな直線になる。`, [{ lines: [ctr(`"（距離）"="（速さ）"×"（時間）"`), ctr(`"1秒ごとに いつも "${v}'m'"ずつ"`)], note: '速さが変わる $y=ax^2$ のほうは、曲線になる' }], '速さが増えていく区間も、直線だと思ってしまうまちがいが多いよ。');
function readRace(v: Vals, k: 'race' | 'baton'): RaceP {
  const q = rSq(v.f[0]);
  if (q.a.n < 0) throw new UserError('距離は 0 以上なので、x² の前の数は正の数にしてください');
  const w = rNum(v.f[1], '一定の速さ', { pos: true, max: 200 }),
    z = rNum(v.f[2], k === 'baton' ? '手前の距離' : 'はじめの差', { min: 0, max: 5000 });
  checkSize('速さ', w, 200, 10);
  checkSize('はじめの差', z, 5000, 10);
  const how = k === 'race' ? rOpt(v, 0, ['m', 's']) : 'm';
  if (k === 'baton' && !z.n) throw new UserError('前の走者が、うしろから近づいてくる場面です。距離は 0 より大きい数にしてください');
  const h = k === 'baton' ? qneg(z) : how === 's' ? qmul(w, z) : z;
  const r = quadOf(q.a, qneg(w), qneg(h));
  if (r.xs.some((s) => s.length > 22)) throw new UserError('答えが、とても長い式になります。もう少し、きりのよい数にしてください');
  okNum(qdiv(w, q.a), qdiv(h, q.a));
  q.dec = decOf(v, q.a, w, z, h) && r.n === 1;
  return { k, q, v: w, h, early: how === 's' && z.n ? z : null };
}
const T = (name: string): { name: string; ops: string; keys: ['frac']; size: 's' } => ({ name, ops: '.', keys: ['frac'], size: 's' });
const EQF = { name: '式', keys: ['x' as const, 'sq' as const, 'frac' as const], ops: '.', size: 'l' as const };
export const raceMod: Mod<RaceP> = {
  kind: {
    k: 'race',
    name: '電車とバス',
    group: 'グラフの利用',
    sub: '追いつくのは何秒後か',
    form: '電車は $y=$ {0}\nバスは秒速 {1} m で、\n電車が出るとき {2} {a}',
    f: [EQF, T('バスの速さ'), T('はじめの差')],
    o: [{ name: 'はじめの差の表し方', items: [{ v: 'm', t: 'm 前を走っている' }, { v: 's', t: '秒前に駅を通過した' }] }],
    ex: [vals('race', ['[1/2]x^2', 10, 0], ['m']), vals('race', ['[1/4]x^2', 5, 24], ['m']), vals('race', ['[1/2]x^2', 8, 5], ['s']), vals('race', ['x^2', 6, 16], ['m'])],
    note: '同時に駅を通過したときは、差に 0 を入れる',
  },
  read: (v) => readRace(v, 'race'),
  text: (p) => `電車（${altSq(p.q)}）が、秒速${alt(nMx(p.v, p.q.dec))}mのバスに追いつく`,
  ask: (p) => {
    const N = num(p.q.dec);
    return { text: `電車が駅を出てから $x$ 秒間に進む距離を $y$ m とすると、$y=${sqMx(p.q)}$ の関係がある。線路と平行な道路を、バスが秒速 $${N(p.v)}'m'$ の一定の速さで、電車と同じ向きに走っている。${p.early ? `バスは、電車が出る $${N(p.early)}$ 秒前に駅の前を通過した。` : p.h.n ? `電車が駅を出たとき、バスは駅より $${N(p.h)}'m'$ 前にいた。` : '電車が駅を出たのと同時に、バスは駅の前を通過した。'}電車がバスに追いつくのは、電車が駅を出てから何秒後か。` };
  },
  start: () => '電車がバスに追いつく時間を求める',
  solve: solveRace,
};
export const batonMod: Mod<RaceP> = {
  kind: {
    k: 'baton',
    name: 'バトンパス',
    group: 'グラフの利用',
    sub: '前の走者が追いつく時間',
    form: '次の走者は $y=$ {0}\n前の走者は秒速 {1} m\n{2} m 手前に来たら走りだす',
    f: [EQF, T('前の走者の速さ'), T('手前の距離')],
    ex: [vals('baton', ['x^2', 8, 12]), vals('baton', ['x^2', 6, 9]), vals('baton', ['2x^2', 8, 6]), vals('baton', ['x^2', 6, 10])],
  },
  read: (v) => readRace(v, 'baton'),
  text: (p) => `バトンパス（次の走者 ${altSq(p.q)}、前の走者 秒速${alt(nMx(p.v, p.q.dec))}m）`,
  ask: (p) => {
    const N = num(p.q.dec);
    return { text: `リレーで、次の走者は、走りだしてから $x$ 秒間に $y$ m 進み、はじめの間は $y=${sqMx(p.q)}$ の関係がある。前の走者は、秒速 $${N(p.v)}'m'$ の一定の速さで走ってくる。前の走者が $${N(qneg(p.h))}'m'$ 手前に来たときに、次の走者が走りだすと、2人がはじめてならぶのは何秒後か。` };
  },
  start: () => 'バトンをわたせる時間を求める',
  solve: solveRace,
};

/* ---- 何 m はなれるか（gap） ---- */

interface GapP {
  k: 'gap';
  q: Sq;
  v: Rat;
  x: Rat;
}
function solveGap(p: GapP): ReturnType<Mod<GapP>['solve']> {
  const { q, v, x } = p,
    N = num(q.dec),
    b = steps(),
    ya = yAt(q, x),
    yb = qmul(v, x),
    d = qsub(yb, ya),
    X = qnum(x);
  const F = new RaceFig(q, qnum(v), 0, X, '電車', 'バス'),
    lead = d.n > 0 ? 'バス' : '電車',
    big = d.n > 0 ? yb : ya,
    small = d.n > 0 ? ya : yb,
    D = N(qsub(big, small));
  b.start([eq('y', sqPen(q)), eq('y', `#b{${coefMx(v, 'x', true, q.dec)}}`)], { label: '電車とバスの式', goal: `$${N(x)}$ 秒後に、何 m はなれているかを求める`, desc: `電車は $y=${sqMx(q)}$、バスは秒速 $${N(v)}$ m なので $y=${coefMx(v, 'x', true, q.dec)}$`, fig: F.scene({ t: 0 }, '電車の曲線と、バスの直線'), why: whyLine('バス', N(v)) });
  b.add(say(`$${N(x)}$ 秒後の、**たて**のはなれ方を見る`), {
    label: `${alt(N(x))}秒後まで動かす`,
    goal: 'はなれている距離は、グラフのどこかを考える',
    desc: '同じ時刻だから、同じ $x$ の所。そこでの高さの差が、はなれた距離',
    fig: F.scene({ t: X, on: [seg('dd', [X, F.fa(X)], [X, F.fb(X)], { pen: 'd', w: 4 })] }, `x が ${alt(N(x))} の所の、2つの点とその間`),
    tween: (t) => F.scene({ t: X * t }, '電車とバスが同時に動く'),
    ms: 2000,
    fresh: true,
    why: why('なぜ、たての差なの？', 'たての目もりは、駅からの**距離**。同じ時刻のとき、たての差は、2つの場所の差になる。', [{ play: [0.4, 0.7, 1].map((k) => F.scene({ t: X * k, on: [seg('dd', [X * k, F.fa(X * k)], [X * k, F.fb(X * k)], { pen: 'd', w: 4 })] }, 'たての差と、道の上のはなれ方')), note: '上の道のはなれ方と、下の紫の線の長さが、いっしょに変わる' }], '横の差は、「同じ場所を通る**時間**の差」だよ。'),
    quiz: choose('はなれている距離は、グラフのどこ？', `$x=${N(x)}$ の所の、たての差`, [['横の差', '横の目もりは、時間だよ'], ['2つのグラフの交点', '交点は、同じ場所にいる所だよ'], ['原点からの長さ', '同じ時刻の、2つの高さをくらべよう']]),
  });
  b.add([eq('y', subLine(q, x))], { label: '電車の進んだ距離', goal: `電車の式に $x=${N(x)}$ を入れる`, desc: `電車は $#a{${N(ya)}}$ m 進んだ`, fresh: true, quiz: chooseVal(`$${N(x)}$ 秒後までに、電車は何 m 進む？`, `$${N(ya)}'m'$`, yNg(q, x).filter(([s]) => !s.startsWith('$-')).map(([s, w]): [string, string] => [s.replace(/\$$/, "'m'$"), w])) });
  b.add([eq('y', `${N(v)}×#b{${N(x)}}=#c{${N(yb)}}`)], { label: 'バスの進んだ距離', goal: `バスの式に $x=${N(x)}$ を入れる`, desc: `バスは $#b{${N(yb)}}$ m 進んだ`, fresh: true });
  b.add(ctr(d.n ? `${N(big)}-${N(small)}=#d{${D}}` : `${N(ya)}=${N(yb)}`), { label: '差を求める', goal: '長いほうから、短いほうをひく', desc: d.n ? `**${lead}**のほうが、$${D}$ m 前にいる` : 'ちょうど同じ場所。追いついたところ', fresh: true, why: why('どちらが前かは、何で分かる？', 'グラフで**上にあるほう**が、前にいる。', [{ fig: F.scene({ t: X }, 'グラフの上下と、道の前後'), note: 'はじめはバスが前。電車はだんだん速くなるので、あとで追いつく' }]) });
  return b.done({ answer: d.n ? `${lead}が $${D}'m'$ 前にいる` : '同じ場所（はなれていない）', check: `電車がバスに追いつくのは $${sqMx(q)}=${coefMx(v, 'x', true, q.dec)}$ のとき、つまり $x=${N(qdiv(v, q.a))}$。$${N(x)}$ 秒後は、その${qeq(x, qdiv(v, q.a)) ? '時刻' : qnum(x) < qnum(qdiv(v, q.a)) ? '前なので、バスが前' : 'あとなので、電車が前'}で合っている。`, doneGoal: 'はなれた距離が分かった！' });
}
export const gapMod: Mod<GapP> = {
  kind: {
    k: 'gap',
    name: '何mはなれるか',
    group: 'グラフの利用',
    sub: '同時に出た電車とバス',
    form: '電車は $y=$ {0}\nバスは秒速 {1} m で同時に駅を通過\n{2} 秒後のはなれ方',
    f: [EQF, T('バスの速さ'), T('時間')],
    ex: [vals('gap', ['[1/2]x^2', 10, 8]), vals('gap', ['x^2', 6, 8]), vals('gap', ['[1/4]x^2', 5, 20])],
  },
  read: (v) => {
    const q = rSq(v.f[0]),
      w = rNum(v.f[1], 'バスの速さ', { pos: true, max: 200 }),
      x = rNum(v.f[2], '時間', { pos: true, max: 1000 });
    if (q.a.n < 0) throw new UserError('距離は 0 以上なので、x² の前の数は正の数にしてください');
    checkSize('時間', x, 1000, 10);
    checkSize('速さ', w, 200, 10);
    okNum(yAt(q, x), qmul(w, x), qdiv(w, q.a));
    q.dec = decOf(v, q.a, w, x, yAt(q, x), qmul(w, x), qdiv(w, q.a));
    return { k: 'gap', q, v: w, x };
  },
  text: (p) => `電車とバスは、${alt(nMx(p.x, p.q.dec))}秒後に何mはなれるか`,
  ask: (p) => ({ text: `電車が駅を出てから $x$ 秒間に進む距離を $y$ m とすると、$y=${sqMx(p.q)}$ の関係がある。電車が駅を出たのと同時に、秒速 $${nMx(p.v, p.q.dec)}'m'$ の一定の速さで、同じ向きに走るバスが駅の前を通過した。$${nMx(p.x, p.q.dec)}$ 秒後、電車とバスは何 m はなれているか。` }),
  start: () => 'はなれている距離を求める',
  solve: solveGap,
};

/* ---- とちゅうから一定の速さ（coast） ---- */

interface CoastP {
  k: 'coast';
  q: Sq;
  t: Rat;
  v: Rat;
  x: Rat;
}
function solveCoast(p: CoastP): ReturnType<Mod<CoastP>['solve']> {
  const { q, t, v, x } = p,
    N = num(q.dec),
    b = steps(),
    yt = yAt(q, t),
    rest = qsub(x, t),
    early = rest.n <= 0,
    more = qmul(v, rest),
    ans = early ? yAt(q, x) : qadd(yt, more);
  const X = Math.max(qnum(x), qnum(t)) * (early ? 1.3 : 1.05),
    [T0, V, YT] = [qnum(t), qnum(v), qnum(yt)];
  const f = (s: number): number => (s <= T0 ? fOf(q)(s) : YT + V * (s - T0));
  const g = firstQuad(X, f(X)),
    B = new Board(g, { x: 40, y: 12, w: 268, h: 190 });
  const x0 = qnum(x);
  /* 点の左上に、高さを書く（右上がりのグラフなので、左上はあいている） */
  const num1 = (px: number, py: number, s: string): El => txt('hv', [px, py], `${s}'m'`, { dx: -10, dy: -12, anchor: 'r', size: 14, pen: 'c', bold: true, box: true });
  const fig = (o: { pt?: boolean; cut?: boolean; on?: El[]; t?: number }, a: string): Scene =>
    paper([...baseOf(B), ...B.put([g.fn('c1', f, { pen: 'a', from: 0, to: T0 }), g.fn('c2', f, { pen: 'd', from: T0, to: X * 1.12 }), ...(o.cut ? [seg('ct', [T0, 0], [T0, g.y1], { pen: 'g', dash: true, w: 1.8 }), dotp('cp', [T0, YT], { pen: 'e', r: 5.5 })] : [])]), ...clearScale(B.put([...(o.on ?? []), ...(o.t !== undefined ? [dotp('now', [o.t, f(o.t)], { pen: 'b', r: 6, hot: true })] : [])]))], 222, a, isScaleNum);
  b.start([ctr(`0≦x≦${N(t)}" のとき  "y=${sqPen(q)}`), ctr(`"そのあと  秒速 "#d{${N(v)}}'m'`)], { label: '2つの区間', goal: `$${N(x)}$ 秒後までに進む距離を求める`, desc: 'はじめは、だんだん速くなる。そのあとは、ずっと同じ速さ', fig: fig({}, 'はじめは曲線、とちゅうから直線になるグラフ') });
  b.add(say(`$x=${N(x)}$ は、${early ? `$${N(t)}$ 秒までの**曲線**の区間` : `$${N(t)}$ 秒をこえた**直線**の区間`}`), {
    label: 'どの区間かを決める',
    goal: `$${N(x)}$ 秒が、どちらの区間に入るかを見る`,
    desc: `$${N(t)}$ 秒が、2つの区間の境目`,
    fig: fig({ cut: true, t: x0 }, `境目は ${alt(N(t))}秒。${alt(N(x))}秒の点は${early ? '曲線' : '直線'}の上`),
    tween: (s) => fig({ cut: true, t: x0 * s }, '点がグラフの上を動く'),
    ms: 2000,
    fresh: true,
    why: why('なぜ、式を2つに分けるの？', '**進み方が変わる**から。速さが増える間は曲線、一定の速さの間は直線。1つの式では表せない。', [{ play: [fig({ cut: true, t: T0 / 2 }, '曲線の区間'), fig({ cut: true, t: (T0 + X) / 2 }, '直線の区間')], note: '青は速さが増えていく区間、紫は一定の速さの区間' }], '速さが増えていく区間も、直線だと思ってしまうまちがいが多いよ。'),
    quiz: choose(`$${N(x)}$ 秒後は、どちらの区間？`, early ? '速さが増えていく区間（曲線）' : '一定の速さの区間（直線）', [[early ? '一定の速さの区間（直線）' : '速さが増えていく区間（曲線）', `境目の $${N(t)}$ 秒と、くらべてみよう`]]),
  });
  if (early) {
    b.add(eq('y', subLine(q, x)), { label: '曲線の式に入れる', goal: `$y=${sqMx(q)}$ に $x=${N(x)}$ を入れる`, desc: `$#c{${N(ans)}}$ m 進んでいる`, fig: fig({ cut: true, t: x0 }, `${alt(N(x))}秒後の距離は ${alt(N(ans))} m`), fresh: true, quiz: chooseVal(`$${N(x)}$ 秒後の距離は？`, `$${N(ans)}'m'$`, [[`$${N(qmul(v, x))}'m'$`, 'まだ、一定の速さにはなっていないよ'], [`$${N(qmul(q.a, x))}'m'$`, '$x$ を2乗するのを、わすれていないかな'], [`$${N(yt)}'m'$`, `それは $${N(t)}$ 秒後の距離だよ`]]) });
    return b.done({ answer: `$${N(ans)}'m'$`, check: `$${N(t)}$ 秒後には $${N(yt)}$ m 進む。$${N(x)}$ 秒後の $${N(ans)}$ m は、${qeq(x, t) ? 'その境目ちょうどの距離' : 'それより短いので合っている'}。`, doneGoal: '進んだ距離が分かった！' });
  }
  b.add(eq('y', subLine(q, t)), { label: '境目までの距離', goal: `はじめの $${N(t)}$ 秒間に進む距離を求める`, desc: `$${N(t)}$ 秒後に、$#c{${N(yt)}}$ m の所にいる`, fig: fig({ cut: true, on: [seg('h1', [0, YT], [T0, YT], { pen: 'c', dash: true, w: 1.8 }), num1(T0, YT, N(yt))], t: T0 }, `境目の点の高さは ${alt(N(yt))}`), fresh: true, quiz: chooseVal(`はじめの $${N(t)}$ 秒間に進む距離は？`, `$${N(yt)}'m'$`, [[`$${N(qmul(q.a, t))}'m'$`, '$x$ を2乗するのを、わすれていないかな'], [`$${N(yAt(q, x))}'m'$`, `この式が使えるのは、$${N(t)}$ 秒までだよ`], [`$${N(qmul(v, t))}'m'$`, 'はじめは、一定の速さではないよ']]) });
  b.add(ctr(`${N(v)}×(${N(x)}-${N(t)})=#c{${N(more)}}`), { label: 'そのあとの距離', goal: `残りの $${N(rest)}$ 秒間に進む距離を求める`, desc: `残りは $${N(x)}-${N(t)}=${N(rest)}$ 秒。秒速 $${N(v)}$ m で $#c{${N(more)}}$ m 進む`, fig: fig({ cut: true, on: [seg('s1', [T0, YT], [x0, YT], { pen: 'b', w: 2.4, ends: '>' }), seg('s2', [x0, YT], [x0, f(x0)], { pen: 'c', w: 2.4, ends: '>' })], t: x0 }, `横の矢印が ${alt(N(rest))}秒、たての矢印が ${alt(N(more))} m`), fresh: true, why: why(`なぜ、${alt(N(x))}秒をかけないの？`, `秒速 $${N(v)}$ m で走ったのは、境目の**あと**だけ。はじめの $${N(t)}$ 秒は、もう計算してある。`, [{ lines: ctr(`${N(x)}-${N(t)}=${N(rest)}`), note: '全部の時間から、境目までの時間をひく' }]), quiz: chooseVal('一定の速さで進む距離は？', `$${N(more)}'m'$`, [[`$${N(qmul(v, x))}'m'$`, 'はじめから、一定の速さだったかな'], [`$${N(qmul(v, t))}'m'$`, '一定の速さで進むのは、境目のあとの時間だよ'], [`$${N(qadd(v, rest))}'m'$`, '距離は、速さ×時間だよ']]) });
  b.add(ctr(`${N(yt)}+${N(more)}=#c{${N(ans)}}`), { label: '2つをたす', goal: '曲線の区間と、直線の区間をたす', desc: `全部で $#c{${N(ans)}}$ m`, fig: fig({ cut: true, on: [seg('hh', [0, f(x0)], [x0, f(x0)], { pen: 'c', dash: true, w: 1.8 }), num1(x0, f(x0), N(ans))], t: x0 }, `${alt(N(x))}秒後の距離は ${alt(N(ans))} m`), fresh: true });
  return b.done({ answer: `$${N(ans)}'m'$`, check: `ずっと $y=${sqMx(q)}$ なら $${N(yAt(q, x))}$ m。とちゅうから速さが増えなくなるので、${qnum(ans) <= qnum(yAt(q, x)) ? 'それより短い' : 'ちがう距離'}。グラフの高さとも合っている。`, doneGoal: '2つの区間を分けて、求められた！' });
}
export const coastMod: Mod<CoastP> = {
  kind: {
    k: 'coast',
    name: '一定の速さになる',
    group: 'グラフの利用',
    sub: 'とちゅうで進み方が変わる',
    form: 'はじめの {1} 秒は $y=$ {0}\nそのあとは秒速 {2} m\n{3} 秒後までに進む距離',
    f: [EQF, T('境目の時間'), T('一定の速さ'), T('時間')],
    ex: [vals('coast', ['2x^2', 4, 16, 10]), vals('coast', ['[1/2]x^2', 8, 8, 6]), vals('coast', ['x^2', 5, 10, 12])],
  },
  read: (v) => {
    const q = rSq(v.f[0]),
      t = rNum(v.f[1], '境目の時間', { pos: true, max: 200 }),
      w = rNum(v.f[2], '一定の速さ', { pos: true, max: 500 }),
      x = rNum(v.f[3], '時間', { pos: true, max: 1000 });
    if (q.a.n < 0) throw new UserError('距離は 0 以上なので、x² の前の数は正の数にしてください');
    [t, w, x].forEach((z) => checkSize('入れた数', z, 1000, 10));
    if (qnum(x) > qnum(t) * 20) throw new UserError('境目の時間にくらべて、求める時間が長すぎます。20倍までにしてください');
    okNum(yAt(q, t), yAt(q, x));
    q.dec = decOf(v, q.a, t, w, x, yAt(q, t), yAt(q, x));
    return { k: 'coast', q, t, v: w, x };
  },
  text: (p) => `${alt(nMx(p.t, p.q.dec))}秒まで ${altSq(p.q)}、そのあと秒速${alt(nMx(p.v, p.q.dec))}m`,
  ask: (p) => {
    const N = num(p.q.dec);
    return { text: `ジェットコースターが動きだしてから $x$ 秒間に進む距離を $y$ m とする。はじめの $${N(p.t)}$ 秒間は $y=${sqMx(p.q)}$ の関係があり、そのあとは秒速 $${N(p.v)}'m'$ の一定の速さで進む。動きだしてから $${N(p.x)}$ 秒間に進む距離は、何 m か。` };
  },
  start: () => '区間を分けて、進む距離を求める',
  solve: solveCoast,
};
