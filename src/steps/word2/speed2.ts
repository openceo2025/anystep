/* 速さの応用。
 *   pond 池のまわり   meet 出会いと追いつき   train 列車の通過   river 川の上り下り   over 列車に追いこされる・すれちがう   ride バイクの送りむかえ */
import { UserError } from '../../core/step.ts';
import { PW, Pond, Road, StepTable, at, boxAt, brace, sheet, walker, type Block } from '../../figure/story.ts';
import { curve, poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Simul } from '../../kit/simul.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { Flow, Q, about, askAns, askE, askT, askXY, cramer, fitPos, isFrac, isPos, name, nd, num, nx, pd, qadd, qdiv, qmul, qsub, sp, td, type Kn, type Rat, type Word } from './word.ts';
import { whyDist } from './speed.ts';

const S5 = [0, 0.25, 0.5, 0.75, 1];

/* ---- pond・meet：反対の向きなら和、同じ向きなら差 ---- */

interface PairP {
  L: number;
  t1: number;
  t2: number;
  pond: boolean;
}
function solvePair(p: PairP): KitSolution {
  const { L, t1, t2, pond } = p;
  const r = cramer(t1, t1, L, t2, -t2, L)!,
    { x, y } = r,
    ok = isPos(x) && isPos(y);
  const f = new Flow(new Simul(`${nx(t1, 'x')}+${nx(t1, 'y')}=${L}`, `${nx(t2, 'x')}-${nx(t2, 'y')}=${L}`));
  const [n1, n2] = pond ? ['反対の向き', '同じ向き'] : ['向かいあう', '追いかける'],
    [h1, h2] = pond ? ['反対の向きのとき', '同じ向きのとき'] : ['向かいあうとき', '追いかけるとき'],
    what = pond ? '1周' : 'はじめの間';
  const [ax, ay, bx, by] = [nx(t1, 'x'), nx(t1, 'y'), nx(t2, 'x'), nx(t2, 'y')];
  const tab = new StepTable('w', [['"道のり（m）"', '"A"', '"B"', what], [`"${n1}（${t1}分）"`, { v: ax, at: 2, pen: 'a' }, { v: ay, at: 2, pen: 'c' }, `${L}`], [`"${n2}（${t2}分）"`, { v: bx, at: 4, pen: 'a' }, { v: by, at: 4, pen: 'c' }, `${L}`]], { head: 'both', rowH: 27, size: 13.5 });
  const row = (i: number): string[] => [1, 2, 3].map((j) => `${i}-${j}`);
  /* 図の中の2人の速さの割合。ほんとうの速さが使えるときは、それで動かす（おそすぎる・速すぎるときは、おさえる） */
  const q = ok ? Math.min(0.8, Math.max(0.35, num(y) / num(x))) : 0.55;
  /** 進んだ割合 u（0〜1）のときの、2つの図 */
  const scene = (k: number, u1: number | null, u2: number | null): Block => {
    const cA: Pen = k ? 'a' : 'g',
      cB: Pen = k ? 'c' : 'g';
    if (pond) {
      const P1 = new Pond('p', { cx: 78, cy: 82, r: 44 }),
        P2 = new Pond('q', { cx: 250, cy: 82, r: 44 });
      const a1 = (u1 ?? 0) / (1 + q),
        b1 = -((u1 ?? 0) * q) / (1 + q),
        /* 追いつくまでの周の数。多すぎると線がかけないので、ほんとうより少なくなることがある */
        a2 = (u2 ?? 0) / (1 - q),
        b2 = a2 * q;
      const lim = (z: number): number => (1 / (1 - q) > 2.9 ? (z * 2.9) / (1 / (1 - q)) : z);
      const c2 = lim(a2),
        d2 = 1 / (1 - q) > 2.9 ? c2 - (u2 ?? 0) : b2;
      const ring = (P: Pond, id: string, a: number, b: number, on: boolean): El[] => [...P.base({ name: `1周\n${L} 'm'` }), ...(on ? [...P.path(`${id}a`, 0, a, { pen: cA, r: 48 }), ...P.path(`${id}b`, 0, b, { pen: cB, r: 40 })] : []), ...P.token(`${id}A`, a + (b < 0 ? 0.015 : 0), 'A', { pen: cA, r: 56 }), ...P.token(`${id}B`, b - (b < 0 ? 0.015 : 0), 'B', { pen: cB, r: 32 })];
      return { els: [txt('n1', at(78, 8), `① ${n1}`, { size: 13, bold: true, enter: 'none' }), txt('n2', at(250, 8), `② ${n2}`, { size: 13, bold: true, enter: 'none' }), ...ring(P1, 'p', a1, b1, u1 !== null), ...ring(P2, 'q', c2, d2, u2 !== null)], h: 150 };
    }
    const far = 1 / (1 - q),
      LEN = Math.min(far, 3.2);
    const X = (m: number): number => 14 + (m / LEN) * (PW - 34);
    const els: El[] = [];
    const lane = (i: number, title: string, a: number, b: number, on: boolean, dirB: 1 | -1): void => {
      const y0 = 64 + i * 74;
      els.push(txt(`l${i}`, at(0, y0 - 55), title, { size: 13, bold: true, anchor: 'l', enter: 'none' }), seg(`g${i}`, at(4, y0), at(PW - 2, y0), { pen: 'g', w: 2, enter: 'none' }));
      if (on) els.push(seg(`a${i}`, at(X(0), y0 + 5), at(X(a), y0 + 5), { pen: cA, w: 3.5, enter: 'none' }), seg(`b${i}`, at(X(1), y0 + (i ? 10 : 5)), at(X(b), y0 + (i ? 10 : 5)), { pen: cB, w: 3.5, enter: 'none' }));
      els.push(...walker(`wa${i}`, X(a), y0, { pen: cA, name: 'A' }), ...walker(`wb${i}`, X(b) + (Math.abs(a - b) < 0.03 ? 13 : 0), y0, { pen: cB, name: 'B', dir: dirB }));
      if (!on) els.push(txt(`d${i}`, at((X(0) + X(1)) / 2, y0 - 10), `${L} 'm'`, { size: 13, bold: true, pen: 'b' }), seg(`da${i}`, at(X(0) + 9, y0 - 1), at(X(1) - 9, y0 - 1), { pen: 'b', w: 2, ends: '<>' }));
    };
    const a1 = (u1 ?? 0) / (1 + q),
      b1 = 1 - ((u1 ?? 0) * q) / (1 + q),
      a2 = (u2 ?? 0) * LEN,
      b2 = far > 3.2 ? 1 + (u2 ?? 0) * (LEN - 1) : 1 + (u2 ?? 0) * (far - 1);
    lane(0, `① ${n1}`, a1, b1, u1 !== null, -1);
    lane(1, `② ${n2}`, a2, b2, u2 !== null, 1);
    return { els, h: 152 };
  };
  const fig = (k: number, v: Kn = {}, u1: number | null = k >= 2 ? 1 : null, u2: number | null = k >= 4 ? 1 : null): Scene => {
    const set: Record<string, string> = { ...(v.x ? { '1-1': nd(qmul(Q(t1), v.x)), '2-1': nd(qmul(Q(t2), v.x)) } : {}), ...(v.y ? { '1-2': nd(qmul(Q(t1), v.y)), '2-2': nd(qmul(Q(t2), v.y)) } : {}) };
    const h = k === 3 || v.on === 0 ? 1 : k === 5 || v.on === 1 ? 2 : 0;
    return sheet(`${pond ? `1周 ${L}m の池を、2人が反対の向きと同じ向きに回る図` : `${L}m はなれた2人が、向かいあって進む図と、A が B を追いかける図`}と、道のりの表${k ? (v.x && v.y ? `。A は分速 ${td(v.x)}m、B は分速 ${td(v.y)}m` : '。A は分速 xm、B は分速 ym') : ''}`, [
      () => scene(k, u1, u2),
      (yy) => tab.at(k === 3 ? 3 : k > 5 ? 9 : k, { y: yy, set, ask: k === 1 ? ['1-1', '1-2'] : k === 3 ? ['2-1', '2-2'] : false, ...(v.both ? { hot: [...row(1), ...row(2)] } : h ? { hot: row(h), signs: { row: h, v: [h === 1 ? '+' : '-', '='] } } : {}) }),
    ], { gap: 4 });
  };
  f.draw({ fig: fig(0), desc: pond ? '同じ池を、反対の向きに回る場合と、同じ向きに回る場合。2つの図に分けてかく' : '向かいあって進む場合と、A が B を追いかける場合。2つの図に分けてかく' });
  f.let('A さんの分速', 'm', 'B さんの分速', 'm', {
    fig: fig(1),
    quiz: askXY('A さんの分速 と B さんの分速', [
      [`${h1}の時間 と ${h2}の時間`, `時間は ${t1} 分と ${t2} 分で、もう分かっているよ`],
      ['A さんが進んだ道のり と B さんが進んだ道のり', '道のりは、①と②で変わってしまうよ。変わらないものを文字にしよう'],
      [`${what}の道のり と A さんの分速`, `${what}は ${L} m と、もう分かっているよ`],
    ]),
    why: why('なぜ、速さを文字にするの？', 'きかれているのは速さで、しかも、**どちらの場合でも、2人の速さは同じ**だから。', [{ text: `分速が $x$ m、$y$ m なら、${t1} 分でも ${t2} 分でも、進んだ道のりが式で書ける。` }]),
  });
  f.put([name(`A が ${t1}分で進む道のり`, ax), name(`B が ${t1}分で進む道のり`, ay)], {
    label: `${t1}分の道のりを表す`,
    goal: `${h1}、2人が進んだ道のりを書く`,
    desc: `道のり ＝ 速さ × 時間。${t1} 分で、A は $${ax}$ m、B は $${ay}$ m`,
    fig: fig(2),
    tween: (t) => fig(2, {}, t),
    ms: 2000,
    quiz: askE(`A さんが ${t1} 分で進む道のりは？`, ax, [
      [`[x/${t1}]`, '道のり ＝ 速さ × 時間 だよ'],
      [`x+${t1}`, '速さと時間は、かけるよ'],
      [bx, `${t2} 分は、もう1つの場合の時間だよ`],
    ]),
    why: whyDist(60, 'm', '分'),
  });
  f.eq(0, {
    fig: fig(3),
    label: `①${pond ? n1 : h1}の式`,
    goal: `${h1}、等しい関係を見つける`,
    desc: `2人の道のりを**合わせる**と、ちょうど${what}の ${L} m`,
    quiz: [
      ...askT('2人が出会ったとき、2人の道のりは？', `合わせると、ちょうど ${L} m`, [
        ['2人とも同じ道のり', '速さがちがうので、進んだ道のりもちがうよ'],
        [`差が、ちょうど ${L} m`, '図の青い線と緑の線を見よう。2本をつなぐと、どうなっているかな？'],
        [`それぞれが ${L} m ずつ`, `1人で ${L} m 進む前に、出会っているよ`],
      ]),
      ...askE('①の式は、どれ？', `${ax}+${ay}=${L}`, [
        [`${ax}-${ay}=${L}`, '反対の向きから近づいて出会うから、2人の道のりはたすよ'],
        [`x+y=${L}`, `$x+y$ は、1 分で2人が進む道のりだよ。${t1} 分では？`],
        [`${ax}+${ay}=${2 * L}`, `図を見よう。2本の線をつなぐと、${pond ? 'ちょうど1周' : 'はじめの間の分'}だけだよ`],
      ]),
    ],
    why: why('なぜ、たすと等しくなるの？', `2人が進んだ道をつなぐと、**${what}をちょうどうめる**から。`, [{ play: S5.map((t) => fig(2, {}, t)), note: '青い線と緑の線がのびて、出会ったところで、すき間がなくなる', ms: 700 }]),
  });
  f.put([name(`A が ${t2}分で進む道のり`, bx), name(`B が ${t2}分で進む道のり`, by)], {
    label: `${t2}分の道のりを表す`,
    goal: `${h2}、2人が進んだ道のりを書く`,
    desc: `こんどは ${t2} 分。A は $${bx}$ m、B は $${by}$ m`,
    fig: fig(4),
    tween: (t) => fig(4, {}, 1, t),
    ms: 2800,
  });
  f.eq(1, {
    fig: fig(5),
    label: `②${pond ? n2 : h2}の式`,
    goal: `A が追いつくとき、等しい関係を見つける`,
    desc: `A は B より、ちょうど${what}の ${L} m だけ**多く**進んで追いつく`,
    quiz: [
      ...askT('A が B に追いついたとき、2人の道のりは？', `A が ${L} m 多い`, [
        ['2人とも同じ道のり', pond ? '同じ所にいても、A は1周よけいに回っているよ' : `A は、${L} m うしろから出発しているよ`],
        [`合わせて ${L} m`, '同じ向きに進むときは、合わせた長さではなく、差に目をつけよう'],
      ]),
      ...askE('②の式は、どれ？', `${bx}-${by}=${L}`, [
        [`${bx}+${by}=${L}`, `同じ向きだから、くらべるのは2人の道のりの差だよ`],
        [`${bx}=${by}`, pond ? '同じ所にいても、A は1周よけいに回っているよ' : 'A は、うしろから追いかけているよ。はじめの間の分だけ多く進むね'],
        [`${by}-${bx}=${L}`, '多く進んだのは、追いついた A のほうだよ'],
      ]),
    ],
    why: why(pond ? 'なぜ、差が1周になるの？' : 'なぜ、差がはじめの間になるの？', pond ? '速い A がうしろから追いつくには、B より**1周多く**回らないといけないから。' : `A は B より ${L} m うしろにいる。追いつくには、その分だけ**多く**進まないといけないから。`, [{ play: S5.map((t) => fig(4, {}, 1, t)), note: pond ? 'A がだんだん先に進んで、1周の差がついたところで、うしろから B にならぶ' : '間がだんだん短くなって、0 になったところで追いつく', ms: 800 }], '「出会う」は和、「追いつく」は差。図の線を見て、決めよう。'),
  });
  f.solve((v) => fig(6, v));
  const l = [ctr(`${t1}×${pd(x)}+${t1}×${pd(y)}=${L}`), ctr(`${t2}×${pd(x)}-${t2}×${pd(y)}=${L}`)];
  if (!ok) {
    f.check(l, { ok: false, fig: fig(6, r), desc: `計算は合っている。でも、B さんの分速が $${nd(y)}$ m は、おかしい`, why: fitPos('速さ') });
    return f.none(`この数だと、B さんの分速が${y.n ? '負の数になる' : ' 0 m になる'}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: `追いつくまでの時間 ${t2} 分は、出会うまでの時間 ${t1} 分より、長くないといけない。` });
  }
  f.check(l, { fig: fig(6, r), desc: '出会うときも、追いつくときも、問題と合う', why: fitPos('速さ') });
  f.answer(`A さん 分速 **${td(x)} m**${about(x, 'm')}、B さん 分速 **${td(y)} m**${about(y, 'm')}`, {
    desc: '$x$ は A さん、$y$ は B さんの分速。「分速」と「m」をつけて答える',
    quiz: askAns(`A さん 分速 $${nd(x)}$ m、B さん 分速 $${nd(y)}$ m`, [
      [`A さん 分速 $${nd(y)}$ m、B さん 分速 $${nd(x)}$ m`, '追いつくのは A さん。速いのは、どちらかな？'],
      [`A さん $${nd(x)}$ 分、B さん $${nd(y)}$ 分`, 'きかれているのは速さだよ。単位を見直そう'],
    ]),
  });
  return f.done(`1 分ごとに考える。近づくときは 1 分に $${nd(x)}+${nd(y)}=${nd(qadd(x, y))}$（m）で、$${L}÷${pd(qadd(x, y))}=${t1}$（分）。追いかけるときは 1 分に $${nd(x)}-${nd(y)}=${nd(qsub(x, y))}$（m）で、$${L}÷${pd(qsub(x, y))}=${t2}$（分）。`.replace(/÷(\[[^\]]*\])/g, '÷$1'));
}
const readPair = (v: Parameters<Word<PairP>['read']>[0], pond: boolean, names: string[]): PairP => {
  const [L, t1, t2] = v.f.map((x, i) => rInt(x, names[i], { min: 1, max: i ? 9999 : 100000 }));
  return { L, t1, t2, pond };
};
const makePair = (t: Parameters<Word<PairP>['make']>[0], k: string, vs: readonly (readonly [number, number])[], lo: number, hi: number): ReturnType<typeof vals> =>
  until(() => {
    const [x, y] = t.pick(vs),
      t1 = t.ri(3, 24),
      L = (x + y) * t1,
      t2 = L / (x - y);
    return L >= lo && L <= hi && L % 50 === 0 && t2 % 1 === 0 && t2 <= 90 && vals(k, [L, t1, t2]);
  });
export const pond: Word<PairP> = {
  kind: {
    k: 'pond',
    name: '池のまわり',
    group: '速さの応用',
    sub: '反対の向き・同じ向き',
    form: '1周 {0} m の池のまわりを、\nA さんと B さんが、同じ所から同時に出発。\n反対の向きに回ると {1} 分後に出会い、\n同じ向きに回ると {2} 分後に、\nA さんが B さんに1周多く回って追いつく',
    f: [
      { name: '池の1周の道のり', ops: '', size: 'm' },
      { name: '出会うまでの時間', ops: '', size: 's' },
      { name: '追いつくまでの時間', ops: '', size: 's' },
    ],
    ex: [vals('pond', [1800, 9, 45]), vals('pond', [2400, 10, 30]), vals('pond', [3000, 12, 60])],
    note: '2人の分速を求める',
  },
  make: (t) => makePair(t, 'pond', [[120, 80], [160, 80], [150, 90], [180, 60], [200, 80], [140, 60], [150, 70], [100, 60], [210, 70]], 800, 4000),
  read: (v) => readPair(v, true, pond.kind.f.map((x) => x.name)),
  text: (p) => `1周${p.L}mの池、反対向きは${p.t1}分で出会い、同じ向きは${p.t2}分で追いつく`,
  ask: (p) => `1周 ${p.L} m の池のまわりを、A さんと B さんが、同じ所から同時に出発して回る。反対の向きに回ると、${p.t1} 分後にはじめて出会う。同じ向きに回ると、${p.t2} 分後に、A さんが B さんにはじめて追いつく。2人の速さは、それぞれ分速何 m？`,
  start: () => 'A さんと B さんの分速を求める',
  solve: solvePair,
};
export const meet: Word<PairP> = {
  kind: {
    k: 'meet',
    name: '出会いと追いつき',
    group: '速さの応用',
    sub: '向かいあう・追いかける',
    form: 'A さんと B さんは、{0} m はなれている。\n同時に出発して、\n向かいあって進むと {1} 分後に出会い、\nA さんが B さんを追いかけると\n{2} 分後に追いつく',
    f: [
      { name: '2人の間の道のり', ops: '', size: 'm' },
      { name: '出会うまでの時間', ops: '', size: 's' },
      { name: '追いつくまでの時間', ops: '', size: 's' },
    ],
    ex: [vals('meet', [1200, 5, 15]), vals('meet', [900, 5, 9]), vals('meet', [840, 6, 42])],
    note: '2人の分速を求める',
  },
  make: (t) => makePair(t, 'meet', [[80, 60], [150, 50], [160, 80], [120, 60], [75, 50], [180, 60], [90, 60], [140, 70]], 300, 3000),
  read: (v) => readPair(v, false, meet.kind.f.map((x) => x.name)),
  text: (p) => `${p.L}mはなれた2人、向かいあうと${p.t1}分で出会い、追いかけると${p.t2}分`,
  ask: (p) => `A さんと B さんは、まっすぐな道で ${p.L} m はなれた所にいる。同時に出発して、向かいあって進むと ${p.t1} 分後に出会う。B さんが A さんから遠ざかる向きに進み、A さんが同じ向きに追いかけると、${p.t2} 分後に追いつく。2人の速さは、それぞれ分速何 m？`,
  start: () => 'A さんと B さんの分速を求める',
  solve: solvePair,
};

/* ---- train ---- */

interface TrainP {
  A: number;
  s: number;
  B: number;
  t: number;
  hide: boolean;
}
/** 列車1つ分の図。w は列車の長さ（px）、先頭が head の所 */
function trainEls(id: string, head: number, y: number, w: number, o: { pen: Pen; ghost?: boolean }): El[] {
  const x = head - w,
    c = { pen: o.pen, ...(o.ghost ? { o: 0.4, dash: true } : {}), enter: 'fade' as const };
  const els: El[] = [poly(`${id}-b`, [at(x, y - 2), at(x, y - 17), at(head - 9, y - 17), at(head, y - 8), at(head, y - 2)], { ...c, fill: o.ghost ? 0.05 : 0.35, w: 1.9 })];
  const n = Math.max(1, Math.floor((w - 14) / 15));
  if (!o.ghost) for (let i = 0; i < n; i++) els.push(boxAt(`${id}-w${i}`, x + 5 + i * 15, y - 14, 8, 5, { pen: o.pen, w: 1.2, fill: 0.02, enter: 'fade' }));
  return els;
}
/** 鉄橋（トンネル）を1回通る図。u（0〜1）は進んだ割合。hide なら「すっかり入ってから、出始めるまで」 */
export function passing(id: string, y: number, o: { title: string; len: string; tl: string; tunnel: boolean; hide: boolean; u: number; dist: string | null; hot: boolean; on: boolean; trainPx?: number }): Block {
  const w = o.trainPx ?? 58,
    x0 = w + 8,
    x1 = PW - w - 8,
    g = y + 58;
  const s0 = o.hide ? x0 + w : x0,
    s1 = o.hide ? x1 : x1 + w,
    head = s0 + (s1 - s0) * o.u;
  const els: El[] = [txt(`${id}-n`, at(0, y + 7), o.title, { size: 13, bold: true, anchor: 'l', enter: 'none', ...(o.hot ? { pen: 'b' as Pen } : {}) })];
  els.push(seg(`${id}-g`, at(0, g), at(PW, g), { pen: 'g', w: 1.8, enter: 'none' }));
  if (o.tunnel) els.push(boxAt(`${id}-br`, x0, g - 25, x1 - x0, 25, { pen: 'g', fill: 0.18, w: 2, enter: 'none' }));
  else {
    els.push(seg(`${id}-br`, at(x0, g + 2), at(x1, g + 2), { pen: 'g', w: 6, enter: 'none' }));
  }
  els.push(txt(`${id}-l`, at((x0 + x1) / 2, g - 33), o.len, { size: 13, bold: true }));
  if (o.u > 0) els.push(...trainEls(`${id}-s`, s0, g, w, { pen: 'a', ghost: true }));
  els.push(...trainEls(`${id}-t`, head, g, w, { pen: o.on ? 'a' : 'g' }));
  const tx = o.hide ? s0 - w / 2 : o.u > 0.99 ? s1 - w / 2 : head - w / 2;
  if (!(o.u > 0.02 && o.u < 0.99)) els.push(txt(`${id}-tl`, at(Math.min(PW - 24, Math.max(24, tx)), o.hide ? g - 33 : g - 26), o.tl, { size: 13, bold: true, pen: o.on ? 'a' : 'g', enter: 'fade' }));
  if (o.dist) els.push(...brace(`${id}-d`, s0, s1, g + 9, o.dist, { down: true, pen: o.hot ? 'b' : 'c', bold: true, ...(o.hot ? { hot: true } : {}) }));
  return { els, h: y + 96 };
}
export const train: Word<TrainP> = {
  kind: {
    k: 'train',
    name: '列車が鉄橋を通過する',
    group: '速さの応用',
    sub: '列車の長さと速さを求める',
    form: '一定の速さで走る列車がある。\n{0} m の鉄橋を、わたり始めてから\nわたり終わるまでに {1} 秒。\n{2} m のトンネルに、\n{a} {3} 秒',
    f: [
      { name: '鉄橋の長さ', ops: '', size: 's' },
      { name: '鉄橋の時間', ops: '', size: 's' },
      { name: 'トンネルの長さ', ops: '', size: 's' },
      { name: 'トンネルの時間', ops: '', size: 's' },
    ],
    o: [{ name: 'トンネルの時間のはかり方', items: [{ v: 'out', t: '入り始めてから、出終わるまでに' }, { v: 'hide', t: '列車がすっかりかくれているのは' }] }],
    ex: [vals('train', [400, 30, 760, 50], ['out']), vals('train', [900, 54, 600, 39], ['out']), vals('train', [320, 25, 880, 35], ['hide'])],
    note: '列車の長さと、秒速を求める',
  },
  make: (t) =>
    until(() => {
      const y = t.pick([15, 18, 20, 24, 25, 30]),
        x = t.pick([80, 100, 120, 140, 160, 180, 200]),
        hide = t.chance(0.3),
        s = t.ri(16, 60),
        u = t.ri(15, 80),
        A = s * y - x,
        B = hide ? u * y + x : u * y - x;
      return A >= 200 && A <= 1200 && B >= 300 && B <= 1800 && Math.abs(A - B) >= 100 && A % 10 === 0 && B % 10 === 0 && s !== u && vals('train', [A, s, B, u], [hide ? 'hide' : 'out']);
    }),
  read: (v) => {
    const [A, s, B, t] = v.f.map((x, i) => rInt(x, train.kind.f[i].name, { min: 1, max: i % 2 ? 9999 : 99999 }));
    const hide = rOpt(v, 0, ['out', 'hide'] as const) === 'hide';
    if (!hide && s === t) throw new UserError(A === B ? '鉄橋とトンネルが同じ長さ・同じ時間だと、式が1つ分しかなく、1つに決まりません。ちがう長さにしてください' : '長さがちがうのに、かかる時間が同じになっています。時間を変えてください');
    return { A, s, B, t, hide };
  },
  text: (p) => `列車が${p.A}mの鉄橋を${p.s}秒、${p.B}mのトンネルを${p.t}秒${p.hide ? '（かくれている時間）' : ''}`,
  ask: (p) => `ある列車が、一定の速さで走っている。長さ ${p.A} m の鉄橋を、わたり始めてからわたり終わるまでに ${p.s} 秒かかった。また、長さ ${p.B} m のトンネルに${p.hide ? `入ったとき、列車が**すっかりかくれていた**のは ${p.t} 秒間だった` : `入り始めてから出終わるまでに ${p.t} 秒かかった`}。この列車の長さと、秒速を求めよう。`,
  start: () => '列車の長さと、秒速を求める',
  solve(p) {
    const { A, s, B, t, hide } = p,
      g = hide ? -1 : 1;
    const r = cramer(1, -s, -A, g, -t, -B)!,
      { x, y } = r,
      ok = isPos(x) && isPos(y) && (!hide || num(x) < B);
    const e1 = `${A}+x=${nx(s, 'y')}`,
      e2 = `${B}${hide ? '-' : '+'}x=${nx(t, 'y')}`;
    const f = new Flow(new Simul(e1, e2));
    const fig = (k: number, v: Kn = {}, u1: number = k >= 2 ? 1 : 0, u2: number = k >= 4 ? 1 : 0): Scene => {
      const tl = v.x ? `${nd(v.x)} 'm'` : k ? "x 'm'" : '？';
      const d1 = v.x ? `${nd(qadd(Q(A), v.x))} 'm'` : `${A}+x "（m）"`,
        d2 = v.x ? `${nd(qadd(Q(B), qmul(Q(g), v.x)))} 'm'` : `${B}${hide ? '-' : '+'}x "（m）"`;
      const h1 = k === 3 || v.on === 0 || !!v.both,
        h2 = k === 5 || v.on === 1 || !!v.both;
      return sheet(`列車が ${A}m の鉄橋と ${B}m のトンネルを通る図${k ? `。列車の長さは ${v.x ? td(v.x) : 'x'}m、秒速は ${v.y ? td(v.y) : 'y'}m` : ''}`, [
        (yy) => passing('p', yy, { title: `① 鉄橋（${s}秒）`, len: `"鉄橋 "${A} 'm'`, tl, tunnel: false, hide: false, u: u1, dist: k >= 2 && u1 >= 1 ? d1 : null, hot: h1, on: k > 0 }),
        (yy) => passing('q', yy, { title: `② トンネル（${t}秒${hide ? '、かくれている' : ''}）`, len: `"トンネル "${B} 'm'`, tl, tunnel: true, hide, u: u2, dist: k >= 4 && u2 >= 1 ? d2 : null, hot: h2, on: k > 0 }),
        (yy) => ({ els: [txt('v', at(PW / 2, yy + (v.y && isFrac(v.y) ? 17 : 8)), `"列車の秒速 "${v.y ? nd(v.y) : k ? 'y' : '？'} 'm'`, { size: 14, bold: true, pen: k ? 'c' : 'g' })], h: yy + (v.y && isFrac(v.y) ? 34 : 18) }),
      ], { gap: 8 });
    };
    f.draw({ fig: fig(0), desc: '列車には長さがある。先頭が鉄橋にかかったところが「わたり始め」' });
    f.let('列車の長さ', 'm', '列車の秒速', 'm', {
      fig: fig(1),
      quiz: askXY('列車の長さ と 列車の秒速', [
        ['鉄橋の長さ と トンネルの長さ', 'どちらも、問題に書いてあるよ'],
        ['列車が進んだ道のり と かかった時間', '時間は分かっているよ。きかれているのは、何と何かな？'],
      ]),
      why: why('列車の長さと速さなのに、いっしょに x、y でいいの？', 'だいじょうぶ。**分からない数が2つ**なら、種類がちがっていてもよい。', [{ text: 'ただし、式の中では、長さは長さと、道のりは道のりとくらべる。' }], '$x$ は m、$y$ は 秒速 m。単位を書いておくと、まざらない。'),
    });
    f.put(name('進んだ道のり', `${A}+x "（m）"`), {
      label: '鉄橋で進んだ道のり',
      goal: 'わたり終わるまでに、列車が進んだ道のりを書く',
      desc: `先頭が鉄橋にかかってから、いちばん後ろが出るまで。鉄橋の ${A} m と、列車の長さ $x$ m`,
      fig: fig(2),
      tween: (u) => fig(2, {}, u),
      ms: 2600,
      quiz: askE('わたり終わるまでに、列車は何 m 進む？', `${A}+x`, [
        [`${A}`, 'それだと、先頭が鉄橋を出たところ。列車のうしろは、まだ鉄橋の上だよ'],
        [`${A}-x`, 'わたり終わるのは、いちばん後ろが出たとき。鉄橋より長く進むよ'],
        [`${A}+2x`, '先頭の動きだけを、はじめから終わりまで追ってみよう'],
      ]),
      why: why('なぜ、列車の長さをたすの？', '「わたり終わる」のは、**いちばん後ろ**が鉄橋を出たとき。先頭は、列車の長さの分だけ、先へ進んでいる。', [{ play: S5.map((u) => fig(2, {}, u)), note: '列車の先頭に注目しよう。鉄橋を出たあとも、列車1つ分だけ進んでいる', ms: 800 }], '列車の長さをたしわすれるのが、いちばん多いまちがい。'),
    });
    f.eq(0, {
      fig: fig(3),
      raw: eq(`${A}+x`, nx(s, 'y'), '=', { tag: '①' }),
      label: '鉄橋の式をつくる',
      goal: '進んだ道のりを、2通りに表す',
      desc: `秒速 $y$ m で ${s} 秒進むと $${nx(s, 'y')}$ m。これが $${A}+x$ m と等しい`,
      quiz: askE('進んだ道のりを、2通りに表した式は？', `${A}+x=${nx(s, 'y')}`, [
        [`${A}=${nx(s, 'y')}`, '列車の長さを、わすれていないかな'],
        [`${A}+x=[y/${s}]`, '道のり ＝ 速さ × 時間 だよ'],
        [`${A}+x=${nx(t, 'y')}`, `鉄橋にかかったのは ${s} 秒だよ`],
      ]),
      why: whyDist(20, 'm', '秒'),
    });
    f.put(name('進んだ道のり', `${B}${hide ? '-' : '+'}x "（m）"`), {
      label: 'トンネルで進んだ道のり',
      goal: `トンネルで、列車が進んだ道のりを書く`,
      desc: hide ? `いちばん後ろが入ってから、先頭が出始めるまで。トンネルより、列車の長さの分だけ短い` : `鉄橋と同じように、トンネルの長さと列車の長さをたす`,
      fig: fig(4),
      tween: (u) => fig(4, {}, 1, u),
      ms: 2600,
      quiz: askE(hide ? 'すっかりかくれている間に、何 m 進む？' : '出終わるまでに、列車は何 m 進む？', `${B}${hide ? '-' : '+'}x`, [
        [`${B}${hide ? '+' : '-'}x`, hide ? 'かくれるのは、いちばん後ろが入ったとき。先頭は、もうトンネルの中だよ' : '出終わるのは、いちばん後ろが出たとき。トンネルより長く進むよ'],
        [`${B}`, hide ? 'かくれ始めたとき、先頭はどこにいるかな？ 図を見よう' : '列車の長さも考えよう'],
      ]),
      ...(hide ? { why: why('こんどは、なぜひくの？', '「すっかりかくれている」のは、**いちばん後ろが入ってから、先頭が出るまで**。先頭は、もう列車1つ分だけ進んだ所から始まる。', [{ play: S5.map((u) => fig(4, {}, 1, u)), note: '先頭が動いた長さは、トンネルから列車1つ分をひいた長さ', ms: 800 }], '「入り始めてから出終わるまで」はたす、「かくれている間」はひく。') } : {}),
    });
    f.eq(1, {
      fig: fig(5),
      raw: eq(`${B}${hide ? '-' : '+'}x`, nx(t, 'y'), '=', { tag: '②' }),
      label: 'トンネルの式をつくる',
      goal: '進んだ道のりを、2通りに表す',
      desc: `秒速 $y$ m で ${t} 秒進むと $${nx(t, 'y')}$ m。速さは、鉄橋のときと同じ`,
      quiz: askE('トンネルのほうの式は、どれ？', `${B}${hide ? '-' : '+'}x=${nx(t, 'y')}`, [
        [`${B}=${nx(t, 'y')}`, '列車の長さを、わすれていないかな'],
        [`${B}${hide ? '-' : '+'}x=${nx(s, 'y')}`, `トンネルのほうは ${t} 秒だよ`],
        [`${B}${hide ? '+' : '-'}x=${nx(t, 'y')}`, '図で、先頭が動いた長さを見直そう'],
      ]),
      why: why('なぜ、式が2つも要るの？', '鉄橋の式だけでは、「長くて速い列車」と「短くておそい列車」の**区別がつかない**から。', [{ text: `$x$ を大きくしても、$y$ も大きくすれば、①は成り立ってしまう。もう1つの式②にも合う組は、1つだけ。` }]),
    });
    f.solve((v) => fig(6, v));
    const l = [name('鉄橋', `${A}+${pd(x)}=${s}×${pd(y)}`), name('トンネル', `${B}${hide ? '-' : '+'}${pd(x)}=${t}×${pd(y)}`)];
    if (!ok) {
      const bad = !isPos(y) ? `秒速が${y.n ? '負の数' : ' 0 m '}になる` : !isPos(x) ? `列車の長さが${x.n ? '負の数' : ' 0 m '}になる` : '列車がトンネルより長くなり、かくれることができない';
      f.check(l, { ok: false, fig: fig(6, r), desc: `計算は合っている。でも、長さ $${nd(x)}$ m、秒速 $${nd(y)}$ m は、問題に合わない`, why: fitPos('長さと速さ') });
      return f.none(`この数だと、${bad}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: '長いほうを通るには、短いほうより長い時間がかかるはず。時間のちがいと、長さのちがいが合っていない。' });
    }
    f.check(l, { fig: fig(6, r), desc: `鉄橋では $${nd(qmul(Q(s), y))}$ m、トンネルでは $${nd(qmul(Q(t), y))}$ m 進む。どちらも合う`, why: fitPos('長さと速さ') });
    f.answer(`列車の長さ **${td(x)} m**${about(x, 'm')}、秒速 **${td(y)} m**${about(y, 'm')}`, {
      desc: '$x$ は列車の長さ、$y$ は秒速。それぞれの単位をつけて答える',
      quiz: askAns(`長さ $${nd(x)}$ m、秒速 $${nd(y)}$ m`, [
        [`長さ $${nd(y)}$ m、秒速 $${nd(x)}$ m`, '$x$ は、何を表していたかな？'],
        [`長さ $${nd(qadd(x, Q(A)))}$ m、秒速 $${nd(y)}$ m`, 'それは、鉄橋をわたる間に進んだ道のりだよ'],
      ]),
    });
    const fast = num(y) > 170 ? 'ただし、本当の列車には無い速さなので、問題の数を見直そう。' : '';
    return f.done((hide ? `先頭が動いた道のりのちがいでも確かめる。$(${B}-${nd(x)})-(${A}+${nd(x)})=${nd(qsub(qsub(Q(B), x), qadd(Q(A), x)))}$（m）を、$${t}-${s}=${t - s}$（秒）のちがいで進むので、秒速 $${nd(y)}$ m と合う。時速に直すと $${nd(qmul(y, Q(18, 5)))}$ km。` : `べつの考え方：2つのちがいは、長さが $${Math.max(A, B)}-${Math.min(A, B)}=${Math.abs(A - B)}$（m）、時間が $${Math.max(s, t)}-${Math.min(s, t)}=${Math.abs(s - t)}$（秒）。秒速は $${Math.abs(A - B)}÷${Math.abs(s - t)}=${nd(y)}$（m）で合う。時速に直すと $${nd(qmul(y, Q(18, 5)))}$ km。`) + fast);
  },
};

/* ---- river・over：速さの和と差 ---- */

interface PmP {
  D: Rat;
  /** 差（x−y）で進む時間と、和（x+y）で進む時間 */
  t1: Rat;
  t2: Rat;
  river: boolean;
}
/** 川を進む船の、速さの矢印。上り（−）と下り（＋） */
function boatRow(id: string, y: number, o: { title: string; up: boolean; k: number; vx: string; vy: string; sum: string | null; hot: boolean; shift: number }): Block {
  const els: El[] = [boxAt(`${id}-wt`, 0, y + 16, PW, 30, { pen: 'a', fill: 0.09, line: false })];
  /* 川の流れの波。いつも右へ流れる */
  for (let i = 0; i < 6; i++) {
    const x = 18 + i * 56;
    els.push(curve(`${id}-f${i}`, [at(x, y + 42), at(x + 6, y + 39), at(x + 12, y + 42), at(x + 18, y + 45), at(x + 24, y + 42)], { pen: 'c', w: 1.4, o: 0.6, enter: 'none' }));
  }
  els.push(txt(`${id}-n`, at(0, y + 7), o.title, { size: 13, bold: true, anchor: 'l', enter: 'none', ...(o.hot ? { pen: 'b' as Pen } : {}) }));
  const d = o.up ? -1 : 1,
    X0 = o.up ? 262 : 62,
    LX = 132,
    LY = 46;
  const bx = X0 + d * o.shift;
  /* 船 */
  els.push(poly(`${id}-b`, [at(bx - 17 * d, y + 25), at(bx + 20 * d, y + 25), at(bx + 12 * d, y + 36), at(bx - 13 * d, y + 36)], { pen: 'd', fill: 0.4, w: 1.8, enter: 'none' }), boxAt(`${id}-c`, bx - 7, y + 17, 13, 8, { pen: 'd', fill: 0.15, w: 1.5, enter: 'none' }));
  if (o.k >= 1) {
    const s = X0 + d * 24,
      tip = s + d * LX;
    els.push(seg(`${id}-x`, at(s, y + 24), at(tip, y + 24), { pen: 'a', w: 3, ends: '>' }), txt(`${id}-xt`, at(s + (d * LX) / 2, y + 11), `"静水 "${o.vx}`, { size: 13, bold: true, pen: 'a' }));
    els.push(seg(`${id}-y`, at(tip, y + 33), at(tip + LY, y + 33), { pen: 'c', w: 3, ends: '>' }), txt(`${id}-yt`, at(o.up ? tip - 22 : tip + LY / 2, o.up ? y + 33 : y + 20), `"流れ "${o.vy}`, { size: 13, bold: true, pen: 'c' }));
    if (o.sum) els.push(...brace(`${id}-s`, s, o.up ? tip + LY : tip + LY, y + 49, o.sum, { down: true, pen: o.hot ? 'b' : 'g', bold: true }));
  }
  return { els, h: y + 74 };
}
/** 列車が人を追いこす・すれちがう図。u は進んだ割合 */
function overRow(id: string, y: number, o: { title: string; same: boolean; u: number; L: string; hot: boolean; on: boolean; done: string | null; ratio: number }): Block {
  const w = 84,
    g = y + 52;
  const els: El[] = [txt(`${id}-n`, at(0, y + 7), o.title, { size: 13, bold: true, anchor: 'l', enter: 'none', ...(o.hot ? { pen: 'b' as Pen } : {}) }), seg(`${id}-g`, at(0, g), at(PW, g), { pen: 'g', w: 1.8, enter: 'none' })];
  /* 追いこす：先頭が人にならんだ所から、最後部が人にならぶ所まで。すれちがう：同じく */
  const px0 = o.same ? 110 : 190,
    k = o.ratio;
  const run = o.same ? w / (1 - k) : w / (1 + k),
    head = px0 + run * o.u,
    man = px0 + (o.same ? 1 : -1) * run * k * o.u;
  if (o.u > 0) els.push(...trainEls(`${id}-s`, px0, g - 0, w, { pen: 'a', ghost: true }));
  els.push(...trainEls(`${id}-t`, head, g, w, { pen: o.on ? 'a' : 'g' }), txt(`${id}-tl`, at(head - w / 2, g - 26), o.L, { size: 12.5, bold: true, pen: o.on ? 'a' : 'g' }));
  els.push(...walker(`${id}-m`, man, g + 26, { pen: o.on ? 'c' : 'g', dir: o.same ? 1 : -1 }), seg(`${id}-g2`, at(0, g + 26), at(PW, g + 26), { pen: 'g', w: 1, dash: true, enter: 'none' }));
  if (o.done) els.push(txt(`${id}-d`, at(o.same ? 40 : 62, g + 14), o.done, { size: 13, bold: true, pen: o.hot ? 'b' : 'g', ...(o.hot ? { hot: true } : {}) }));
  return { els, h: y + 82 };
}
function solvePm(p: PmP): KitSolution {
  const { D, t1, t2, river } = p;
  const v1 = qdiv(D, t1),
    v2 = qdiv(D, t2),
    x = qmul(qadd(v1, v2), Q(1, 2)),
    y = qmul(qsub(v2, v1), Q(1, 2)),
    r = { x, y };
  const ok = isPos(y);
  const f = new Flow(new Simul(`x-y=${nMx(v1)}`, `x+y=${nMx(v2)}`));
  const [n1, n2] = river ? ['上り', '下り'] : ['追いこされる', 'すれちがう'],
    U = river ? 'km' : 'm',
    tu = river ? '時間' : '秒',
    vs = river ? '時速' : '秒速';
  const NX = river ? '静水での船の時速' : '列車の秒速',
    NY = river ? '川の流れの時速' : 'A さんの秒速';
  const tab = new StepTable('w', [['', `"${river ? '進む速さ' : '1秒に進む差・和'}（${U}）"`, `"時間（${tu}）"`, river ? `"道のり（${U}）"` : `"列車の長さ（${U}）"`], [n1, { v: 'x-y', at: 2 }, nd(t1), nd(D)], [n2, { v: 'x+y', at: 3 }, nd(t2), nd(D)]], { head: 'both', rowH: 26, size: 13 });
  const row = (i: number): string[] => [1, 2, 3].map((j) => `${i}-${j}`);
  const ratio = ok ? Math.min(0.42, Math.max(0.12, num(y) / num(x))) : 0.25;
  const fig = (k: number, v: Kn = {}, a: number = k >= 2 ? 1 : 0, b: number = k >= 3 ? 1 : 0): Scene => {
    const set: Record<string, string> = v.x && v.y ? { '1-1': nd(qsub(v.x, v.y)), '2-1': nd(qadd(v.x, v.y)) } : v.x ? { '1-1': `${nd(v.x)}-y`, '2-1': `${nd(v.x)}+y` } : v.y ? { '1-1': `x-${pd(v.y)}`, '2-1': `x+${pd(v.y)}` } : {};
    const h = k === 4 || v.on === 0 ? 1 : k === 5 || v.on === 1 ? 2 : 0;
    const [vx, vy] = [v.x ? nd(v.x) : 'x', v.y ? nd(v.y) : 'y'];
    return sheet(`${river ? '船が川を上る図と下る図' : '列車が人を追いこす図と、人とすれちがう図'}と、速さ・時間・${river ? '道のり' : '列車の長さ'}の表${k ? (v.x && v.y ? `。${NX}は ${td(v.x)}${U}、${NY}は ${td(v.y)}${U}` : `。${NX}は x${U}、${NY}は y${U}`) : ''}`, [
      (yy) => (river ? boatRow('p', yy, { title: '① 上り ←', up: true, k, vx, vy, sum: k >= 2 ? `${vx}-${vy}` : null, hot: h === 1, shift: 0 }) : overRow('p', yy, { title: `① 追いこされる（${nd(t1)}秒）`, same: true, u: a, L: `${nd(D)} 'm'`, hot: h === 1, on: k > 0, done: k >= 2 && !isFrac(x) && !isFrac(y) && `${vx}${vy}`.length <= 8 ? `"1秒に " ${vx}-${vy}` : null, ratio })),
      (yy) => (river ? boatRow('q', yy, { title: '② 下り →', up: false, k, vx, vy, sum: k >= 3 ? `${vx}+${vy}` : null, hot: h === 2, shift: 0 }) : overRow('q', yy, { title: `② すれちがう（${nd(t2)}秒）`, same: false, u: b, L: `${nd(D)} 'm'`, hot: h === 2, on: k > 0, done: k >= 3 && !isFrac(x) && !isFrac(y) && `${vx}${vy}`.length <= 8 ? `"1秒に " ${vx}+${vy}` : null, ratio })),
      (yy) => tab.at(k > 3 ? 9 : k, { y: yy, set, ask: k === 1 ? ['1-1'] : k === 2 ? ['2-1'] : false, ...(v.both ? { hot: [...row(1), ...row(2)] } : h ? { hot: row(h), signs: { row: h, v: ['×', '='] } } : {}) }),
    ], { gap: 6 });
  };
  f.draw({ fig: fig(0), desc: river ? '川の水は、いつも右へ流れている。上りは流れにさからい、下りは流れにのる' : '追いこされるときは同じ向き、すれちがうときは反対の向き。2つの図に分けてかく' });
  f.let(NX, U, NY, U, {
    fig: fig(1),
    quiz: askXY(`${NX} と ${NY}`, [
      river ? ['上りの時速 と 下りの時速', 'それは計算で出せるよ。きかれているのは、船そのものの速さと、流れの速さだね'] : ['列車の長さ と 列車の秒速', `長さは ${td(D)} m と、もう分かっているよ`],
      river ? ['上りの時間 と 下りの時間', '時間は、2つとも分かっているよ'] : ['追いこされる時間 と すれちがう時間', '時間は、2つとも分かっているよ'],
    ]),
    why: river ? why('「静水での速さ」って、何？', '**流れのない水**の上で、船が進む速さ。船の力だけの速さのこと。', [{ text: '動く歩道の上を歩くのと同じ。自分の歩く速さと、歩道の速さは別々のもので、合わさって進む。' }], '「船の速さ」と「じっさいに進む速さ」は、ちがう。流れの分だけ変わる。') : why('なぜ、列車の長さが道のりになるの？', '人の横を通りすぎるには、**先頭がならんでから、最後がならぶまで**。人から見ると、列車1つ分だけ動く。', [{ play: S5.map((t) => fig(1, {}, t, 0)), note: '上の図で、人と列車の先頭、そのあと、人と列車の最後がならぶ', ms: 700 }]),
  });
  f.put(river ? name('上りの時速', 'x-y "（km）"') : name('1秒で開く長さ', 'x-y "（m）"'), {
    label: river ? '上りの速さを表す' : '追いこすときの差',
    goal: river ? '上るときに、じっさいに進む速さを書く' : '同じ向きのとき、1秒でどれだけ差がつくかを書く',
    desc: river ? '上りは、流れにおしもどされる。流れの分だけ、おそくなる' : '同じ向きだから、人も前へ進む。1秒で開く長さは、速さの**差**',
    fig: fig(2),
    ...(river ? {} : { tween: (t: number) => fig(2, {}, t), ms: 2200 }),
    quiz: askE(river ? '上りで進む時速は、どれ？' : '1秒で、列車は人より何 m 多く進む？', 'x-y', [
      ['x+y', river ? '上りは、流れと反対の向きだよ。速くなるかな、おそくなるかな？' : '人も、同じ向きに進んでいるよ'],
      ['x', river ? '流れにおしもどされる分を、考えに入れよう' : 'それは、人が止まっているときだよ'],
      ['y-x', river ? '船が上へ進めるのは、船のほうが速いからだよ' : '速いのは、列車のほうだよ'],
    ]),
    why: river ? why('なぜ、ひくの？', '船が前へ $x$ km 進む間に、水が船ごとうしろへ $y$ km 動かすから。', [{ lines: ctr('10-2=8'), note: 'たとえば、静水で時速 10 km の船が、時速 2 km の流れをのぼると、時速 8 km' }]) : why('なぜ、速さをひくの？', '1秒で、列車は $x$ m、人は $y$ m、**同じ向き**に進む。開くのは、その差だけ。', [{ lines: ctr('20-2=18'), note: 'たとえば、秒速 20 m の列車と、秒速 2 m の人なら、1秒に 18 m ずつ追いこす' }]),
  });
  f.put(river ? name('下りの時速', 'x+y "（km）"') : name('1秒で近づく長さ', 'x+y "（m）"'), {
    label: river ? '下りの速さを表す' : 'すれちがうときの和',
    goal: river ? '下るときに、じっさいに進む速さを書く' : '反対の向きのとき、1秒でどれだけ動くかを書く',
    desc: river ? '下りは、流れにおされる。流れの分だけ、速くなる' : '反対の向きだから、おたがいに近づく。1秒で動く長さは、速さの**和**',
    fig: fig(3),
    ...(river ? {} : { tween: (t: number) => fig(3, {}, 1, t), ms: 2000 }),
    quiz: askE(river ? '下りで進む時速は、どれ？' : '1秒で、列車と人は合わせて何 m 動く？', 'x+y', [
      ['x-y', river ? '下りは、流れと同じ向きだよ' : '反対の向きに進むと、おたがいに近づくよ'],
      ['x', river ? '流れにおされる分を、考えに入れよう' : '人も、列車のほうへ進んでいるよ'],
    ]),
    why: river ? why('なぜ、たすの？', '船が前へ $x$ km 進む間に、水が船ごと前へ $y$ km 動かすから。', [{ lines: ctr('10+2=12'), note: 'たとえば、静水で時速 10 km の船が、時速 2 km の流れを下ると、時速 12 km' }], '上りと下りで、たし算とひき算を逆にしないように。流れの矢印を見て決めよう。') : why('なぜ、こんどはたすの？', '1秒で、列車は $x$ m、人は $y$ m、**向かいあって**進む。2つを合わせた分だけ、すれちがいが進む。', [{ lines: ctr('20+2=22'), note: 'たとえば、秒速 20 m の列車と、秒速 2 m の人なら、1秒に 22 m ずつすれちがう' }], '「追いこす」は差、「すれちがう」は和。向きを図で見て決めよう。'),
  });
  const show = (t: Rat): string => (t.n === 1 && t.d === 1 ? '' : nd(t));
  const raw = (i: 0 | 1): ReturnType<typeof eq> => {
    const t = i ? t2 : t1,
      e = i ? 'x+y' : 'x-y';
    return eq(show(t) ? `${show(t)}(${e})` : e, nd(D), '=', { tag: i ? '②' : '①' });
  };
  const word = river ? '道のり' : '列車の長さ';
  f.eq(0, {
    fig: fig(4),
    raw: raw(0),
    label: `${n1}式をつくる`.replace('上り式', '上りの式').replace('される式', 'されるときの式'),
    desc: river ? `時速 $(x-y)$ km で ${td(t1)} 時間進むと、${td(D)} km` : `1秒に $(x-y)$ m ずつで ${td(t1)} 秒。これが、列車の長さ ${td(D)} m`,
    quiz: askE(`「${n1}」の行からできる式は、どれ？`, `${nd(t1)}(x-y)=${nd(D)}`, [
      [`${nd(t2)}(x-y)=${nd(D)}`, `${n1}のは、${td(t1)} ${tu}だよ`.replace('上りのは', '上りにかかるのは')],
      [`${nd(t1)}(x+y)=${nd(D)}`, river ? '上りは、流れの分だけおそくなるよ' : '同じ向きのときは、和かな、差かな？'],
      [`[(x-y)/${nd(t1)}]=${nd(D)}`, `${word} ＝ 速さ × 時間 だよ`],
    ]),
    why: whyDist(river ? 8 : 20, U, tu),
  });
  f.eq(1, {
    fig: fig(5),
    raw: raw(1),
    label: `${n2}式をつくる`.replace('下り式', '下りの式').replace('がう式', 'がうときの式'),
    desc: river ? `時速 $(x+y)$ km で ${td(t2)} 時間進むと、${td(D)} km` : `1秒に $(x+y)$ m ずつで ${td(t2)} 秒。これも、列車の長さ ${td(D)} m`,
    quiz: askE(`「${n2}」の行からできる式は、どれ？`, `${nd(t2)}(x+y)=${nd(D)}`, [
      [`${nd(t2)}(x-y)=${nd(D)}`, river ? '下りは、流れの分だけ速くなるよ' : '反対の向きのときは、和かな、差かな？'],
      [`${nd(t1)}(x+y)=${nd(D)}`, `${n2}のは、${td(t2)} ${tu}だよ`.replace('下りのは', '下りにかかるのは')],
    ]),
  });
  const same1 = t1.n === t1.d && t2.n === t2.d;
  if (!same1)
    f.tidy({
      label: '両辺を時間でわる',
      goal: 'かっこの前の数をなくして、かんたんな式にする',
      desc: `①は両辺を ${td(t1)}、②は両辺を ${td(t2)} でわる。${river ? '上りと下りの時速' : '1秒で動く長さ'}が出る`,
      fig: fig(6),
      quiz: askE('①の両辺をわると、どうなる？', `x-y=${nMx(v1)}`, [
        [`x-y=${nd(qmul(D, t1))}`, '両辺を「わる」んだよ'],
        [`x-y=${nd(D)}`, '右辺も、同じ数でわろう'],
        [`x-y=${nMx(v2)}`, `それは、②を ${td(t2)} でわったときの数だよ`],
      ]),
      why: why('かっこをはずすより、わるほうがいいの？', 'どちらでも解ける。先にわると、**数が小さくなって**、たすだけで $y$ が消える形になる。', [{ lines: [ctr(`x-y=${nMx(v1)}`), ctr(`x+y=${nMx(v2)}`)], note: 'この形は「和と差」。たすと $y$ が、ひくと $x$ が消える' }]),
    });
  f.solve((v) => fig(6, v));
  const l = [name(n1, `${nd(t1)}×(${nd(x)}-${pd(y)})=${nd(D)}`), name(n2, `${nd(t2)}×(${nd(x)}+${pd(y)})=${nd(D)}`)];
  if (!ok) {
    f.check(l, { ok: false, fig: fig(6, r), desc: `計算は合っている。でも、${NY}が $${nd(y)}$ ${U} は、おかしい`, why: fitPos('速さ') });
    return f.none(`この数だと、${NY}が${y.n ? '負の数になる' : ` 0 ${U} になる`}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: river ? '下りは流れにのるので、上りより短い時間で着くはず。上りと下りの時間を見直そう。' : 'すれちがうほうが、追いこされるより短い時間ですむはず。2つの時間を見直そう。' });
  }
  f.check(l, { fig: fig(6, r), desc: river ? '上りも下りも、問題の道のりと合う' : 'どちらの場合も、列車の長さと合う', why: fitPos('速さ') });
  const [SX, SY] = river ? ['静水での船の速さ', '川の流れの速さ'] : ['列車', 'A さん'];
  f.answer(`${SX} ${vs} **${td(x)} ${U}**${about(x, U)}、${SY} ${vs} **${td(y)} ${U}**${about(y, U)}`, {
    desc: `$x$ は${sp(NX)}、$y$ は${sp(NY)}`,
    quiz: askAns(`${SX} ${vs} $${nd(x)}$ ${U}、${SY} ${vs} $${nd(y)}$ ${U}`, [
      [`${SX} ${vs} $${nd(y)}$ ${U}、${SY} ${vs} $${nd(x)}$ ${U}`, '速いのは、どちらかな？'],
      [`${SX} ${vs} $${nd(v2)}$ ${U}、${SY} ${vs} $${nd(v1)}$ ${U}`, river ? 'それは、下りと上りの速さだよ。きかれているのは、船と流れの速さだね' : 'それは、速さの和と差だよ'],
    ]),
  });
  return f.done(river ? `じっさいに進めてみる。上りは時速 $${nd(x)}-${pd(y)}=${nd(v1)}$（km）で $${nd(D)}÷${pd(v1)}=${nd(t1)}$（時間）、下りは時速 $${nd(x)}+${pd(y)}=${nd(v2)}$（km）で $${nd(D)}÷${pd(v2)}=${nd(t2)}$（時間）。` : `時速に直してみると、列車は $${nd(qmul(x, Q(18, 5)))}$ km、A さんは $${nd(qmul(y, Q(18, 5)))}$ km。列車のほうが、ずっと速い。1秒に動く長さは $${nd(v1)}$ m と $${nd(v2)}$ m で、時間をかけると、どちらも列車の長さ $${nd(D)}$ m になる。`);
}
export const river: Word<PmP> = {
  kind: {
    k: 'river',
    name: '川の上り下り',
    group: '速さの応用',
    sub: '船の速さと、流れの速さ',
    form: '川にそって {0} km はなれた2つの町を、\n船で往復する。\n上りに {1} 時間、下りに {2} 時間かかった',
    f: [
      { name: '2つの町の間の道のり', ops: '.', size: 's' },
      { name: '上りの時間', keys: ['frac'], ops: '.', size: 's' },
      { name: '下りの時間', keys: ['frac'], ops: '.', size: 's' },
    ],
    ex: [vals('river', [24, 3, 2]), vals('river', [30, 5, 3]), vals('river', [18, '1.5', 1])],
    note: '静水（流れのない水）での船の速さと、流れの速さを求める',
  },
  make: (t) =>
    until(() => {
      const x = t.ri(6, 20),
        y = t.ri(1, 5),
        a = t.pick([2, 3, 4, 5, 6]),
        D = (x - y) * a,
        b = D / (x + y);
      return y * 2 < x && D <= 72 && (b * 2) % 1 === 0 && b >= 1 && b < a && vals('river', [D, a, Q(b * 2, 2).d === 1 ? b : `${b}`]);
    }),
  read: (v) => ({ D: rNum(v.f[0], '2つの町の間の道のり', { pos: true, max: 10000, noFrac: true }), t1: rNum(v.f[1], '上りの時間', { pos: true, max: 1000 }), t2: rNum(v.f[2], '下りの時間', { pos: true, max: 1000 }), river: true }),
  text: (p) => `${td(p.D)}kmの川を、上り${td(p.t1)}時間、下り${td(p.t2)}時間で往復する船`,
  ask: (p) => `川にそって $${nd(p.D)}$ km はなれた2つの町がある。この間を船で往復すると、上りに $${nd(p.t1)}$ 時間、下りに $${nd(p.t2)}$ 時間かかった。静水（流れのない水）での船の速さと、川の流れの速さは、それぞれ時速何 km？ ただし、どちらの速さも一定とする。`,
  start: () => '船の速さと、川の流れの速さを求める',
  solve: solvePm,
};
export const over: Word<PmP> = {
  kind: {
    k: 'over',
    name: '列車に追いこされる',
    group: '速さの応用',
    sub: '追いこすのは差、すれちがうのは和',
    form: '線路にそった道を、A さんが\n一定の速さで進む。\n長さ {0} m の列車に、うしろから\n追いこされるのに {1} 秒、\n同じ長さ・同じ速さの列車と\nすれちがうのに {2} 秒かかった',
    f: [
      { name: '列車の長さ', ops: '', size: 's' },
      { name: '追いこされる時間', ops: '.', size: 's' },
      { name: 'すれちがう時間', ops: '.', size: 's' },
    ],
    ex: [vals('over', [180, 12, 9]), vals('over', [120, 8, 6]), vals('over', [200, 10, 8])],
    note: '列車の秒速と、A さんの秒速を求める',
  },
  make: (t) =>
    until(() => {
      const x = t.ri(12, 28),
        y = t.ri(1, 5),
        L = t.pick([96, 120, 140, 160, 168, 180, 200, 210, 240, 252]),
        a = L / (x - y),
        b = L / (x + y);
      return a % 1 === 0 && b % 1 === 0 && vals('over', [L, a, b]);
    }),
  read: (v) => ({ D: Q(rInt(v.f[0], '列車の長さ', { min: 1, max: 10000 })), t1: rNum(v.f[1], '追いこされる時間', { pos: true, max: 1000, noFrac: true }), t2: rNum(v.f[2], 'すれちがう時間', { pos: true, max: 1000, noFrac: true }), river: false }),
  text: (p) => `長さ${td(p.D)}mの列車に、追いこされるのに${td(p.t1)}秒、すれちがうのに${td(p.t2)}秒`,
  ask: (p) => `線路にそったまっすぐな道を、A さんが一定の速さで進んでいる。長さ ${td(p.D)} m の列車に、うしろから追いこされるのに ${td(p.t1)} 秒かかった。また、向かいから来た、同じ長さで同じ速さの列車とすれちがうのに ${td(p.t2)} 秒かかった。列車と A さんの速さは、それぞれ秒速何 m？`,
  start: () => '列車の秒速と、A さんの秒速を求める',
  solve: solvePm,
};

/* ---- ride：バイクの送りむかえ ---- */

interface RideP {
  D: number;
  w: number;
  v: number;
}
export const ride: Word<RideP> = {
  kind: {
    k: 'ride',
    name: 'バイクで順番に送る',
    group: '速さの応用',
    sub: '1人ずつ乗せて、同時に着く',
    form: 'P さんと Q さんが、家から {0} km の駅へ行く。\n歩く速さは時速 {1} km、\nバイクは時速 {2} km で、\n1人だけ、うしろに乗せられる。\n先に P さんを乗せ、とちゅうでおろす。\nすぐ引き返して、歩いている Q さんを乗せ、\nP さんと同時に駅に着いた',
    f: [
      { name: '家から駅までの道のり', ops: '', size: 's' },
      { name: '歩く時速', ops: '', size: 's' },
      { name: 'バイクの時速', ops: '', size: 's' },
    ],
    ex: [vals('ride', [12, 4, 36]), vals('ride', [15, 5, 35]), vals('ride', [18, 4, 60])],
    note: 'おろした所と、乗せた所を求める',
  },
  make: (t) => {
    const [w, k] = t.pick([[4, 9], [5, 9], [4, 5], [5, 7], [4, 7], [5, 5], [4, 6], [3, 9]] as const),
      m = k % 2 ? (k + 3) / 2 : k + 3;
    return vals('ride', [m * t.ri(1, 3), w, w * k]);
  },
  read: (v) => {
    const [D, w, s] = v.f.map((x, i) => rInt(x, ride.kind.f[i].name, { min: 1, max: 9999 }));
    if (s <= w) throw new UserError('バイクの速さは、歩く速さより速くしてください');
    return { D, w, v: s };
  },
  text: (p) => `${p.D}kmの駅へ、時速${p.v}kmのバイクが2人を順番に送る（歩きは時速${p.w}km）`,
  ask: (p) => `P さんと Q さんが、家から ${p.D} km はなれた駅へ行く。バイクは、うしろに1人しか乗せられない。まず P さんを乗せて走り、とちゅうの X 地点でおろすと、すぐに引き返した。P さんは、そこから駅まで歩いた。Q さんは、はじめから歩いていて、Y 地点でバイクに乗り、駅へ向かった。すると、2人は同時に駅に着いた。歩く速さは2人とも時速 ${p.w} km、バイクは時速 ${p.v} km。X 地点と Y 地点は、それぞれ家から何 km の所？`,
  start: () => 'X 地点と Y 地点の、家からの道のりを求める',
  solve(p) {
    const { D, w, v } = p,
      k = Q(v, w);
    /* Q が Y まで歩く間に、バイクは x＋(x−y)。P が駅まで歩く間に、バイクは (x−y)＋(D−y) */
    const r = cramer(2, Q(-(k.n + k.d), k.d), 0, Q(-(k.n + k.d), k.d), 2, qsub(Q(D), qmul(k, Q(D))))!,
      { x, y } = r;
    const e1 = `[y/${w}]=[(2x-y)/${v}]`,
      e2 = `[(${D}-x)/${w}]=[(x-2y+${D})/${v}]`;
    const f = new Flow(new Simul(e1, e2));
    const R = new Road('r', { len: D, lanes: 1, places: [{ name: '家', icon: 'house' }, { name: '駅', icon: 'bldg' }], y: 14, side: 44 });
    const X = num(x),
      Y = num(y);
    /* 時刻：バイクが X に着く a、Y で Q に会う b、駅に着く c */
    const a = X / v,
      b = a + (X - Y) / v,
      c = b + (D - Y) / v;
    const place = (s: number): { bike: number; dir: 1 | -1; P: number; Q: number } => ({
      bike: s < a ? v * s : s < b ? X - v * (s - a) : Y + v * (s - b),
      dir: s >= a && s < b ? -1 : 1,
      P: s < a ? v * s : X + w * (s - a),
      Q: s < b ? w * s : Y + v * (s - b),
    });
    const PX = (m: number): number => R.X(Math.max(0, Math.min(D, m)));
    const fig = (n: number, q: Kn = {}, s: number = n === 0 ? c : n <= 2 ? (n === 1 ? c : b) : c, part: 0 | 1 | 2 = n === 2 || n === 3 || q.on === 0 ? 1 : n === 4 || n === 5 || q.on === 1 ? 2 : 0): Scene => {
      const o = place(s),
        G = R.Y(0);
      const els: El[] = [...R.base()];
      /* 2つの地点が近いときや、駅・家のすぐ近くのときは、数まで書くと文字が重なる。名前だけにする */
      const room = PX(X) - Math.max(PX(Y), 52) > 76 && PX(X) < PX(D) - 34 && !isFrac(x) && !isFrac(y);
      if (n >= 1) {
        els.push(seg('mx', at(PX(X), G - 5), at(PX(X), G + 5), { pen: 'a', w: 3 }), txt('mxt', at(PX(X), G + 16), q.x && room ? `"X "${nd(q.x)} 'km'` : '"X"', { size: 13, bold: true, pen: 'a' }), seg('my', at(PX(Y), G - 5), at(PX(Y), G + 5), { pen: 'c', w: 3 }), txt('myt', at(Math.max(PX(Y), 52), G + 16), q.y && room ? `"Y "${nd(q.y)} 'km'` : '"Y"', { size: 13, bold: true, pen: 'c' }));
      }
      els.push(...walker('b', PX(o.bike), G, { by: 'bike', pen: 'd', dir: o.dir }), txt('pn', at(PX(o.P), G - 44), '"P"', { size: 13.5, bold: true, pen: 'b', enter: 'none' }), txt('qn', at(PX(o.Q) + (Math.abs(PX(o.Q) - PX(o.P)) < 14 ? -14 : 0), G - 44), '"Q"', { size: 13.5, bold: true, pen: 'e', enter: 'none' }));
      if (s >= a && s < c) els.push(...walker('wp', PX(o.P), G, { pen: 'b' }));
      if (s < b && s > 0) els.push(...walker('wq', PX(o.Q), G, { pen: 'e' }));
      /* 下に、それぞれが動いた道を、行ったり来たりの形でかく */
      const base = G + 36;
      const lab = (i: string, y0: number, t: string, pen: Pen): El => txt(i, at(0, y0), t, { size: 12.5, bold: true, pen, anchor: 'l', enter: 'none' });
      const L1 = n >= 1 ? 1 : 0.35,
        hi = (on: boolean): { w: number; o: number } => ({ w: on ? 4 : 2.4, o: part && !on ? 0.28 : L1 });
      const row = (id: string, y0: number, m0: number, m1: number, pen: Pen, on: boolean, walkIt: boolean): El => seg(id, at(PX(m0), y0), at(PX(m1), y0), { pen, ends: '>', enter: 'none', ...hi(on), ...(walkIt ? { dash: true } : {}) });
      els.push(
        lab('l1', base, 'バイク', 'd'),
        row('b1', base - 4, 0, X, 'd', part === 1, false),
        row('b2', base + 5, X, Y, 'd', part > 0, false),
        row('b3', base + 14, Y, D, 'd', part === 2, false),
        lab('l2', base + 32, '"P 歩く"', 'b'),
        row('p1', base + 32, X, D, 'b', part === 2, true),
        lab('l3', base + 50, '"Q 歩く"', 'e'),
        row('q1', base + 50, 0, Y, 'e', part === 1, true),
      );
      const num1 = (q.x && q.y) || n >= 6 ? null : part === 1 && n >= 2 ? ['x', 'x-y', 'y'] : part === 2 && n >= 4 ? ['x-y', `${D}-y`, `${D}-x`] : null;
      const y2 = base + 68;
      if (num1) els.push(txt('say', at(PW / 2, y2), part === 1 ? `"バイク " ${num1[0]}+(${num1[1]})" km、Q " ${num1[2]} "km"` : `"バイク " (${num1[0]})+(${num1[1]})" km、P " ${num1[2]} "km"`, { size: 13, bold: true, pen: 'b' }));
      return sheet(`家から駅までの道と、バイク・P さん・Q さんが動いた道${q.x && q.y ? `。X は家から ${td(q.x)}km、Y は家から ${td(q.y)}km` : ''}`, [() => ({ els, h: y2 + 12 })]);
    };
    f.draw({ fig: fig(0), tween: (t) => fig(0, {}, c * t), ms: 4600, desc: 'バイクは「行く → 引き返す → また行く」。点線は、歩いた道' });
    f.let('家から X 地点までの道のり', 'km', '家から Y 地点までの道のり', 'km', {
      fig: fig(1),
      quiz: askXY('家から X 地点まで と 家から Y 地点まで', [
        ['P さんの速さ と Q さんの速さ', `歩く速さは、2人とも時速 ${w} km と分かっているよ`],
        ['家から駅まで と 駅から Y 地点まで', `家から駅までは ${D} km と、もう分かっているよ`],
      ]),
      why: why('なぜ、2つの場所を文字にするの？', '2つの場所が決まれば、バイク・P さん・Q さんの**動いた道のりが、ぜんぶ書ける**から。', [{ text: `たとえば、P さんが歩くのは X 地点から駅まで。$(${D}-x)$ km と書ける。` }]),
    });
    f.put([name('Q が歩いた道のり', "y 'km'"), name('バイクの道のり', "x+(x-y)=2x-y 'km'")], {
      label: 'Q が乗るまでを見る',
      goal: 'Q さんがバイクに乗るまでに、動いた道のりを書く',
      desc: 'バイクは、X 地点まで $x$ km 行き、Y 地点まで $(x-y)$ km もどる',
      fig: fig(2),
      tween: (t) => fig(2, {}, b * t),
      ms: 3200,
      quiz: askT('バイクが X から Y までもどる道のりは？', '$(x-y)$ km', [
        ['$y$ km', 'それは、家から Y までだよ'],
        ['$(y-x)$ km', '駅に近いのは、X のほうだよ'],
        ['$x$ km', '家まではもどらないよ。Y で Q さんに会うね'],
      ]),
      why: why('なぜ、2x−y になるの？', '行きの $x$ と、もどりの $(x-y)$ をたすから。', [{ lines: [ctr('x+(x-y)=2x-y')], note: 'バイクの矢印の、上の2本をつなげた長さ' }]),
    });
    f.eq(0, {
      fig: fig(3),
      raw: eq(`[y/${w}]`, `[(2x-y)/${v}]`, '=', { tag: '①' }),
      label: '時間が等しい式（前半）',
      desc: 'Q さんが歩いた時間と、バイクが走った時間は同じ',
      quiz: askE('①の式は、どれ？', `[y/${w}]=[(2x-y)/${v}]`, [
        [`y=2x-y`, '同じなのは時間。道のりは、バイクのほうが長いよ'],
        [`[y/${v}]=[(2x-y)/${w}]`, `歩く速さは時速 ${w} km。どちらを ${w} でわるかな？`],
        [`[y/${w}]=[x/${v}]`, 'バイクは、引き返した分も走っているよ'],
      ]),
      why: why('なぜ、時間が等しいの？', '2人は**同時に家を出て**、Y 地点で**同時に会う**から。その間にたった時間は、同じ。', [{ text: '時間 ＝ 道のり ÷ 速さ。それぞれの道のりを、それぞれの速さでわる。' }], '道のりを ＝ でむすばないように。バイクは速いので、同じ時間に長く走る。'),
    });
    f.put([name('P が歩いた道のり', `${D}-x 'km'`), name('バイクの道のり', `x-2y+${D} 'km'`)], {
      label: 'P がおりたあとを見る',
      goal: 'P さんがおりてから駅までに、動いた道のりを書く',
      desc: `バイクは、X から Y へ $(x-y)$ km もどり、Y から駅へ $(${D}-y)$ km 走る。合わせて $(x-y)+(${D}-y)=x-2y+${D}$`,
      fig: fig(4),
      tween: (t) => fig(4, {}, a + (c - a) * t),
      ms: 3200,
      quiz: askT('P さんが歩いた道のりは？', `$(${D}-x)$ km`, [
        ['$x$ km', 'それは、バイクに乗っていた道のりだよ'],
        [`$(${D}-y)$ km`, '$y$ は、Q さんがバイクに乗った所だよ'],
      ]),
    });
    f.eq(1, {
      fig: fig(5),
      raw: eq(`[(${D}-x)/${w}]`, `[(x-2y+${D})/${v}]`, '=', { tag: '②' }),
      label: '時間が等しい式（後半）',
      desc: 'P さんがおりてから駅に着くまでの時間と、バイクがそこから駅に着くまでの時間は同じ',
      quiz: askE('②の式は、どれ？', `[(${D}-x)/${w}]=[(x-2y+${D})/${v}]`, [
        [`[(${D}-x)/${v}]=[(x-2y+${D})/${w}]`, `歩いているのは P さんだよ。時速 ${w} km でわるのは、どちらかな？`],
        [`[x/${w}]=[(x-2y+${D})/${v}]`, 'P さんが歩いたのは、X 地点から駅までだよ'],
        [`${D}-x=x-2y+${D}`, '同じなのは、道のりではなく時間だよ'],
      ]),
      why: why('こんどは、なぜ等しいの？', 'P さんがおりたのと、バイクが引き返したのは**同時**。駅に着いたのも**同時**だから。', [{ text: '「同時に始まって、同時に終わる」2つの動きをさがすと、時間の式がつくれる。' }]),
    });
    f.solve((z) => fig(6, z));
    const t1 = qdiv(y, Q(w)),
      t2 = qdiv(qsub(Q(D), x), Q(w));
    f.check([name('Q が歩く時間', `${nd(y)}÷${w}=${nMx(t1)}"時間"`), name('バイクの前半', `${nd(qsub(qmul(Q(2), x), y))}÷${v}=${nMx(qdiv(qsub(qmul(Q(2), x), y), Q(v)))}"時間"`), name('P が歩く時間', `${nd(qsub(Q(D), x))}÷${w}=${nMx(t2)}"時間"`), name('バイクの後半', `${nd(qadd(qsub(x, qmul(Q(2), y)), Q(D)))}÷${v}=${nMx(qdiv(qadd(qsub(x, qmul(Q(2), y)), Q(D)), Q(v)))}"時間"`)], {
      fig: fig(6, r),
      desc: '前半も後半も、時間が等しい。X は Y より駅に近く、図とも合う',
      why: fitPos('道のり'),
    });
    f.answer(`X 地点 **${td(x)} km**${about(x, 'km')}、Y 地点 **${td(y)} km**${about(y, 'km')}`, {
      desc: '$x$、$y$ は、家からの道のり',
      quiz: askAns(`X 地点 $${nd(x)}$ km、Y 地点 $${nd(y)}$ km`, [
        [`X 地点 $${nd(y)}$ km、Y 地点 $${nd(x)}$ km`, 'P さんをおろした X のほうが、駅に近いよ'],
        [`X 地点 $${nd(qsub(x, y))}$ km、Y 地点 $${nd(y)}$ km`, 'X 地点も、家からの道のりで答えるよ'],
      ]),
    });
    return f.done(`2人とも同じ速さで歩き、同時に着いたので、歩いた道のりは同じはず。P さんは $${D}-${pd(x)}=${nd(qsub(Q(D), x))}$（km）、Q さんは $${nd(y)}$ km で、たしかに同じになっている。`);
  },
};
