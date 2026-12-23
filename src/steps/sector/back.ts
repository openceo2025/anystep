/* おうぎ形の問題（逆に求める）：中心角、半径、弧と半径から面積、弧と面積から半径。 */
import { Q, qdiv, qeq, qint, qmul, type Rat } from '../../core/rational.ts';
import type { Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { eq } from '../../kit/line.ts';
import { vals } from '../../kit/vals.ts';
import { qnum } from '../../math/num.ts';
import { ask, CM, CM2, cutMx, dbl, decOf, Fm, frMx, half, LEN, no, PI, R360, rDeg, rLen, rootOf, rOpt, rPi, sq, type Def } from './base.ts';
import { ask2, rootRows } from './circle.ts';
import { onion, sec, type SecO } from './figs.ts';
import { shareRows } from './sector.ts';
import { whyArea, whyBack, whyHalf, whyLen, whyRatio } from './whys.ts';

type AW = 'arc' | 'area';
const WN = { arc: '弧の長さ', area: '面積' } as const;
const UN = { arc: CM, area: CM2 } as const;
const col = (w: AW): string => (w === 'arc' ? 'b' : 'c');
const WO = { name: 'わかっているもの', items: [{ v: 'arc', t: '弧の長さ（cm）' }, { v: 'area', t: '面積（cm²）' }] };
const partsOf = (s: Rat): number | undefined => (s.d <= 24 && s.d > 1 ? s.d : undefined);

/* ---- cen：中心角を求める ---- */

interface Cen {
  r: Rat;
  c: Rat;
  w: AW;
  s: Rat;
  a: Rat;
  f: Fm;
}
const mark = (w: AW, v: string, ids: SecO['ids']): Partial<SecO> => (w === 'arc' ? { bl: v, ids: { ...ids, b: 'i1' } } : { sl: v, ids: { ...ids, s: 'i1' } });
const cenFig = (d: Cen, o: Partial<SecO> = {}): Scene => sec({ a: qnum(d.a), rl: d.f.n(d.r) + CM, al: 'x', ...mark(d.w, d.f.pi(d.c) + UN[d.w], { r: 'i0' }), ...o });

/** 円全体（円周・円の面積）を求める行 */
export function wholeRows(b: Builder, r: Rat, w: AW, f: Fm, fig: Scene): Rat {
  const at = f.n(r),
    v = w === 'arc' ? dbl(r) : sq(r),
    L = w === 'arc' ? '"円周"' : '"円の面積"';
  const e = w === 'arc' ? `2π×${at}` : `π×${f.sq(r)}`;
  b.group({
    label: w === 'arc' ? '円周を求める' : '円の面積を求める',
    goal: `くらべるために、円全体の${w === 'arc' ? 'まわりの長さ' : '面積'}を求める`,
    desc: `同じ半径の円全体は、$${e}=#d{${f.pi(v)}}$`,
    quiz: ask(`${WN[w]}とくらべる、円全体の量は？`, f.pi(v), [
      [f.pi(w === 'arc' ? sq(r) : dbl(r)), w === 'arc' ? 'それは円の面積。弧は長さだから、長さどうしでくらべよう' : 'それは円周。面積は、面積どうしでくらべよう'],
      [f.pi(w === 'arc' ? r : half(v)), w === 'arc' ? '円周は $2πr$。2倍を忘れていないかな' : '半径を2回かけて、π をつけよう'],
      [f.pi(w === 'arc' ? dbl(v) : sq(dbl(r))), '半径と直径を、とりちがえていないかな'],
    ]),
  });
  b.step(eq(L, e.replace(at, `#a{${at}}`)), { label: '円全体の式を書く', desc: w === 'arc' ? '弧は長さだから、もとにするのは円周 $2πr$' : '面積だから、もとにするのは円の面積 $πr^2$', fig, why: w === 'arc' ? whyLen(r, f) : whyArea(r, f) });
  b.step(eq(L, `#d{${f.pi(v)}}`), { label: '計算する', desc: `円全体で $#d{${f.pi(v)}}${UN[w]}$` });
  return v;
}
export const cenK: Def<Cen> = {
  kind: {
    k: 'cen',
    name: '中心角を求める',
    group: '逆に求める',
    sub: '弧の長さや面積から',
    form: '半径 {0} cm で、{a}が {1} の\nおうぎ形の中心角',
    f: [LEN('半径'), PI('弧の長さや面積')],
    o: [WO],
    ex: [vals('cen', [6, '2π'], ['arc']), vals('cen', [6, '15π'], ['area']), vals('cen', [9, '12π'], ['arc'])],
    note: 'π のキーで $2π$ のように打つ',
  },
  read: (v) => {
    const w = rOpt(v, 0, ['arc', 'area']),
      r = rLen(v, 0, '半径'),
      c = rPi(v, 1, WN[w]),
      f = new Fm(decOf(v));
    const all = w === 'arc' ? dbl(r) : sq(r),
      s = qdiv(c, all);
    if (qnum(s) >= 1) throw no(`半径 ${f.t(r)}cm の円は、${w === 'arc' ? '1周で' : '全体で'} ${f.tpi(all)}${w === 'arc' ? 'cm' : 'cm²'}。${WN[w]}は、それより小さくしてください`);
    return { r, c, w, s, a: qmul(R360, s), f };
  },
  text: (d) => `半径${d.f.t(d.r)}cm、${WN[d.w]}${d.f.tpi(d.c)}${d.w === 'arc' ? 'cm' : 'cm²'}のおうぎ形の中心角`,
  ask: (d) => ({ text: `半径 $${d.f.n(d.r)}$ cm、${WN[d.w]} $${d.f.pi(d.c)}${UN[d.w]}$ のおうぎ形の、**中心角**を求めよう。` }),
  start: () => 'おうぎ形の中心角を求める',
  fig: (d) => cenFig(d),
  solve(d) {
    const { r, c, w, s, a, f } = d,
      b = steps(),
      C = f.pi(c),
      A = f.n(a);
    b.start([], { label: '問題の図', desc: `わかっているのは、#a{半径}と${w === 'arc' ? '#b{弧の長さ}' : '#c{面積}'}。中心角を $#e{x}°$ とする`, goal: '中心角を求める', fig: cenFig(d) });
    const all = wholeRows(b, r, w, f, cenFig(d, { whole: w === 'arc' ? 'len' : 'area' })),
      Al = f.pi(all);
    const k = col(w);
    b.group({
      label: '比例式をつくる',
      goal: '角の比と、大きさの比を等しいとおく',
      desc: `中心角と1まわりの比は、${WN[w]}と円全体の比に等しい`,
      quiz: ask2('比例式は、どれ？', `x:360=${C}:${Al}`, [
        [`x:360=${Al}:${C}`, '左が「一部：全体」なら、右も「一部：全体」の順にしよう'],
        [`x:180=${C}:${Al}`, '1まわりは 360° だよ'],
        [`x:360=${C}:${f.n(r)}`, 'くらべる相手は半径ではなく、円全体だよ'],
      ]),
    });
    b.step(eq(`#e{x}:360`, `#${k}{${C}}:#d{${Al}}`), { label: '比を等しいとおく', desc: `$#e{x}°$ と $360°$ の比 = $#${k}{${C}}$ と $#d{${Al}}$ の比`, fresh: true, fig: cenFig(d, { hot: 'a' }), why: whyRatio(WN[w]) });
    b.step(eq(`#e{x}:360`, `#${k}{${s.n}}:#d{${s.d}}`), { label: '比をかんたんにする', desc: `$${C}:${Al}$ を同じ数でわって、$${s.n}:${s.d}$。${WN[w]}は、円全体の $${frMx(s)}$`, fig: cenFig(d, { parts: partsOf(s), hot: w === 'arc' ? 'b' : 's' }) });
    b.group({
      label: '比例式を解く',
      goal: 'x だけにする',
      desc: `外がわの積 = 内がわの積 で、$x=${A}$`,
      quiz: ask('x は、どれ？', A, [
        [f.n(qdiv(a, Q(2))), 'もとにする角は、180° ではなく 360° だよ'],
        [f.n(qdiv(R360, Q(s.n === 1 ? s.d + 1 : s.d))), `$360÷${s.d}×${s.n}$ を、計算してみよう`],
        [f.n(Q(360 - Math.round(qnum(a)))), 'それは、おうぎ形ではない残りの角だよ'],
      ]),
    });
    b.step(eq(`#e{x}×#d{${s.d}}`, `360×#${k}{${s.n}}`), {
      label: 'たすきにかける',
      desc: `比例式 $a:b=c:d$ では、$a×d=b×c$。外がわどうし、内がわどうしをかける`,
      fresh: true,
      why: why('なぜ、外と内の積が等しいの？', '比が等しいとき、**比の値**（わり算した分数）も等しい。分母をはらうと、かけ算の形になる。', [{ lines: [eq('[x/360]', `[${s.n}/${s.d}]`), eq(`x×${s.d}`, `360×${s.n}`)], note: `両辺に $360$ と $${s.d}$ をかけた形` }]),
    });
    if (s.n !== 1) b.step(eq('#e{x}', `[360×${s.n}/${s.d}]`), { label: `両辺を${s.d}でわる`, badge: `÷${s.d}`, desc: `$x$ についている $${s.d}$ でわる` });
    b.step(eq('#e{x}', `#e{${A}}`), { label: s.n === 1 ? `両辺を${s.d}でわる` : '計算する', badge: s.n === 1 ? `÷${s.d}` : undefined, desc: `中心角は $#e{${A}°}$。円を ${s.d} 個に分けた、${s.n} 個分の角`, fig: cenFig(d, { al: `${A}°`, parts: undefined, hot: 'a' }) });
    return b.done({
      answer: `$${A}°$`,
      check: `$${w === 'arc' ? `2π×${f.n(r)}` : `π×${f.sq(r)}`}×[${A}/360]=${C}$。問題の${WN[w]}と同じになる！`,
      doneGoal: '中心角が求められた！',
    });
  },
};

/* ---- rad：半径を求める ---- */

interface Rad {
  a: Rat;
  c: Rat;
  w: AW;
  r: Rat;
  s: Rat;
  f: Fm;
}
const radFig = (d: Rad, o: Partial<SecO> = {}): Scene => sec({ a: qnum(d.a), rl: 'x', al: `${d.f.n(d.a)}°`, ...mark(d.w, d.f.pi(d.c) + UN[d.w], { a: 'i0' }), ...o });
export const radK: Def<Rad> = {
  kind: {
    k: 'rad',
    name: '半径を求める',
    group: '逆に求める',
    sub: '中心角と、弧や面積から',
    form: '中心角 {0}° で、{a}が {1} の\nおうぎ形の半径',
    f: [{ name: '中心角', ops: '.', size: 's' }, PI('弧の長さや面積')],
    o: [WO],
    ex: [vals('rad', [60, '4π'], ['arc']), vals('rad', [90, '9π'], ['area']), vals('rad', [150, '10π'], ['arc'])],
    note: 'π のキーで $4π$ のように打つ',
  },
  read: (v) => {
    const w = rOpt(v, 0, ['arc', 'area']),
      a = rDeg(v, 0),
      c = rPi(v, 1, WN[w]),
      s = qdiv(a, R360),
      all = qdiv(c, s);
    const r = w === 'arc' ? half(all) : rootOf(all);
    const f = new Fm(decOf(v));
    if (!r) throw no(`この面積だと、円全体が ${f.tpi(all)}cm² になり、半径がきりのよい数になりません。円全体が 36π や 64π になるような数にしてください`);
    return { a, c, w, r, s, f };
  },
  text: (d) => `中心角${d.f.t(d.a)}°、${WN[d.w]}${d.f.tpi(d.c)}${d.w === 'arc' ? 'cm' : 'cm²'}のおうぎ形の半径`,
  ask: (d) => ({ text: `中心角 $${d.f.n(d.a)}°$、${WN[d.w]} $${d.f.pi(d.c)}${UN[d.w]}$ のおうぎ形の、**半径**を求めよう。` }),
  start: () => 'おうぎ形の半径を求める',
  fig: (d) => radFig(d),
  solve(d) {
    const { a, c, w, r, s, f } = d,
      b = steps(),
      C = f.pi(c),
      all = qdiv(c, s),
      Al = f.pi(all),
      k = col(w),
      nm = w === 'arc' ? '円周' : '円の面積',
      inv = qdiv(Q(1), s);
    b.start([], { label: '問題の図', desc: `わかっているのは、#e{中心角}と${w === 'arc' ? '#b{弧の長さ}' : '#c{面積}'}。半径を $#a{x}$ cm とする`, goal: '半径を求める', fig: radFig(d) });
    shareRows(b, a, f, { a: qnum(a), rl: 'x', al: `${f.n(a)}°`, ...mark(w, C + UN[w], undefined) });
    b.group({
      label: `${nm}にもどす`,
      goal: '一部の大きさから、円全体の大きさを求める',
      desc: `$${C}$ が円の $${frMx(s)}$ だから、${nm}は $${C}÷${frMx(s)}=${Al}$`,
      quiz: ask(`${nm}を求める式は、どれ？`, `${C}÷${frMx(s)}`, [
        [`${C}×${frMx(s)}`, 'それだと、もっと小さくなるよ。円全体は、おうぎ形より大きいはず'],
        [`${C}+360`, '長さや面積と、角度はたせないよ'],
        [`${C}×360`, '1まわりの角ではなくて、割合を使おう'],
      ]),
    });
    const cut = cutMx([{ v: c, pi: true }], inv, f);
    b.step(eq(`"${nm}"`, `#${k}{${C}}÷#e{${frMx(s)}}`), { label: '割合でわる', desc: `「${nm} × $${frMx(s)}$ = $${C}$」だから、逆にわり算でもどす`, fresh: true, fig: radFig(d, { parts: partsOf(s), hot: w === 'arc' ? 'b' : 's' }), why: whyBack(s, C, nm, f, c) });
    b.step(eq(`"${nm}"`, cut ?? `#${k}{${C}}×#e{${frMx(inv)}}`), { label: '逆数をかける', desc: `$${frMx(s)}$ でわるのは、$${frMx(inv)}$ をかけるのと同じ` });
    b.step(eq(`"${nm}"`, `#d{${Al}}`), { label: '計算する', desc: `円全体では $#d{${Al}}${UN[w]}$`, fig: radFig(d, { whole: w === 'arc' ? 'len' : 'area', parts: partsOf(s) }) });
    const figR = radFig(d, { rl: f.n(r) + CM, hot: 'r' });
    if (w === 'arc') {
      b.add(eq('2π#a{x}', `#d{${Al}}`), {
        label: '半径の方程式をつくる',
        goal: '円周の公式を使って、方程式にする',
        desc: `円周は $2πr$。半径を $x$ とすると、$2πx=${Al}$`,
        fresh: true,
        why: whyLen(r, f),
        quiz: ask2('方程式は、どれ？', `2πx=${Al}`, [
          [`πx^2=${Al}`, 'それは面積の公式。いまわかったのは、円周だよ'],
          [`2πx=${C}`, `$${C}$ は弧だけの長さ。$2πx$ は円1周分だよ`],
          [`πx=${Al}`, '円周は「直径×π」。半径の2つ分だよ'],
        ]),
      });
      b.add(eq('x', `[${Al}/2π]=#a{${f.n(r)}}`), {
        label: '両辺を2πでわる',
        goal: 'x だけにする',
        desc: `$2π$ でわると、π が約分で消えて $x=${f.n(r)}$`,
        badge: '÷2π',
        fig: figR,
        why: why('なぜ、2π でわるの？', '$2πx$ は、$x$ に $2π$ をかけたもの。かけた数でわれば、$x$ だけにもどる。', [{ lines: [eq('[2πx/2π]', 'x'), eq(`[${Al}/2π]`, f.n(r))], note: '答えに π は残らない。半径は、まっすぐな線の長さ' }]),
        quiz: ask('半径は、どれ？', f.n(r), [
          [f.n(all), 'それは直径。2でも、わろう'],
          [f.n(half(c)), '弧の長さではなく、円周のほうを使おう'],
          [f.pi(r), 'π は、約分で消えるよ'],
        ]),
      });
    } else {
      b.add(eq('π#a{x}^2', `#d{${Al}}`), {
        label: '半径の方程式をつくる',
        goal: '円の面積の公式を使って、方程式にする',
        desc: `円の面積は $πr^2$。半径を $x$ とすると、$πx^2=${Al}$`,
        fresh: true,
        why: whyArea(r, f),
        quiz: ask2('方程式は、どれ？', `πx^2=${Al}`, [
          [`2πx=${Al}`, 'それは円周の公式。いまわかったのは、面積だよ'],
          [`πx^2=${C}`, `$${C}$ はおうぎ形だけの面積。$πx^2$ は円全体だよ`],
          [`πx=${Al}`, '面積は、半径を2回かけるよ'],
        ]),
      });
      rootRows(b, all, r, f, radFig(d), figR);
    }
    return b.done({
      answer: `$${f.n(r)}${CM}$`,
      check: `$${w === 'arc' ? `2π×${f.n(r)}` : `π×${f.sq(r)}`}×${frMx(s)}=${C}$。問題の${WN[w]}と同じになる！`,
      doneGoal: '半径が求められた！',
    });
  },
};

/* ---- sl：弧の長さと半径から、面積 ---- */

interface Sl {
  l: Rat;
  r: Rat;
  a: number;
  f: Fm;
}
const slFig = (d: Sl, o: Partial<SecO> = {}): Scene => sec({ a: d.a, rl: d.f.n(d.r) + CM, bl: d.f.pi(d.l) + CM, ids: { r: 'i1', b: 'i0' }, ...o });
const ckArc = (l: Rat, r: Rat, f: Fm): Rat => {
  const s = qdiv(l, dbl(r));
  if (qnum(s) >= 1) throw no(`半径 ${f.t(r)}cm の円は、1周で ${f.tpi(dbl(r))}cm。弧の長さは、それより短くなるようにしてください`);
  return s;
};
export const slK: Def<Sl> = {
  kind: {
    k: 'sl',
    name: '弧と半径から面積',
    group: '逆に求める',
    sub: '中心角がなくても出せる',
    form: '弧の長さ {0} cm、半径 {1} cm の\nおうぎ形の面積',
    f: [PI('弧の長さ'), LEN('半径')],
    ex: [vals('sl', ['6π', 9]), vals('sl', ['4π', 5]), vals('sl', ['5π', 6])],
    note: '弧の長さは $6π$ のように、π をつけて打つ',
  },
  read: (v) => {
    const l = rPi(v, 0, '弧の長さ'),
      r = rLen(v, 1, '半径'),
      f = new Fm(decOf(v));
    return { l, r, f, a: qnum(ckArc(l, r, f)) * 360 };
  },
  text: (d) => `弧の長さ${d.f.tpi(d.l)}cm、半径${d.f.t(d.r)}cmのおうぎ形の面積`,
  ask: (d) => ({ text: `弧の長さ $${d.f.pi(d.l)}$ cm、半径 $${d.f.n(d.r)}$ cm のおうぎ形の、**面積**を求めよう。` }),
  start: () => 'おうぎ形の面積を求める',
  fig: (d) => slFig(d),
  solve(d) {
    const { l, r, f } = d,
      b = steps(),
      v = half(qmul(l, r)),
      Ls = f.pi(l),
      R = f.n(r);
    b.start([], { label: '問題の図', desc: 'わかっているのは、#b{弧の長さ}と#a{半径}。中心角は、わかっていない', goal: 'おうぎ形の面積を求める', fig: slFig(d) });
    b.group({
      label: '面積の公式をえらぶ',
      goal: '弧と半径だけで使える公式をえらぶ',
      desc: 'おうぎ形の面積は $\\S=[1/2]ℓr$。「[1/2] × 弧 × 半径」'.replace('[1/2] ×', '$[1/2]$ ×'),
      quiz: ask('面積を求める式は、どれ？', `[1/2]×${Ls}×${R}`, [
        [`${Ls}×${R}`, '三角形の面積と同じ形。2でわるのを忘れないで'],
        [`[1/2]×${Ls}×${R}^2`, '半径をかけるのは、1回だけだよ'],
        [`π×${f.sq(r)}`, 'それは、円全体の面積だよ'],
      ]),
    });
    const an = d.a;
    b.step(eq('\\S', '[1/2]#b{ℓ}#a{r}'), { label: '公式を書く', desc: '弧 $#b{ℓ}$ を底辺、半径 $#a{r}$ を高さとみた、三角形の面積と同じ', fig: onion(1, an, Ls + CM, R + CM), tween: (t) => (t < 1 ? onion(t, an) : onion(1, an, Ls + CM, R + CM)), ms: 1900, why: whyHalf(l, r, an, f) });
    b.step(eq('\\S', `[1/2]×#b{${Ls}}×#a{${R}}`), { label: '数を入れる', desc: `$#b{ℓ}$ に $#b{${Ls}}$、$#a{r}$ に $#a{${R}}$ を入れる`, fig: slFig(d, { hot: 'b' }) });
    b.group({
      label: '計算する',
      goal: '約分して、π をうしろに書く',
      desc: `計算すると $#c{${f.pi(v)}}$`,
      quiz: ask('計算すると、どれ？', f.pi(v), [
        [f.pi(dbl(v)), '$[1/2]$ を、かけ忘れていないかな'],
        [f.n(v), 'π をつけ忘れているよ'],
        [f.pi(half(v)), '$[1/2]$ をかけるのは、1回だけだよ'],
      ]),
    });
    const e1 = l.d === 1 && l.n % 2 === 0,
      e2 = r.d === 1 && r.n % 2 === 0;
    if (e1 || e2) b.step(eq('\\S', e1 ? `[1/~{2}{1}]×#b{~{${l.n}}{${l.n / 2}}π}×#a{${R}}` : `[1/~{2}{1}]×#b{${Ls}}×#a{~{${r.n}}{${r.n / 2}}}`), { label: '約分する', desc: `2 と $${e1 ? f.n(l) : R}$ を約分する` });
    b.step(eq('\\S', `#c{${f.pi(v)}}`), {
      label: '計算する',
      desc: `面積は $#c{${f.pi(v)}${CM2}}$`,
      fig: slFig(d, { hot: 's', sl: f.pi(v) + CM2, bl: undefined }),
      why: why('なぜ、中心角がなくても求められるの？', '弧の長さと半径がわかると、中心角はもう決まっている。だから、中心角を調べなくても、面積が出せる。', [
        { lines: [eq('"割合"', `[#b{${Ls}}/2π×#a{${R}}]=${frMx(qdiv(l, dbl(r)))}`), eq('"面積"', `π×${f.sq(r)}×${frMx(qdiv(l, dbl(r)))}=${f.pi(v)}`)], note: '割合を使う求め方。同じ答えになる' },
      ]),
    });
    return b.done({
      answer: `$${f.pi(v)}${CM2}$`,
      check: `割合で求めてみる。弧は円周 $${f.pi(dbl(r))}$ の $${frMx(qdiv(l, dbl(r)))}$ だから、面積は $${f.pi(sq(r))}×${frMx(qdiv(l, dbl(r)))}=${f.pi(v)}$。同じ答え！`,
      doneGoal: '面積が求められた！',
    });
  },
};

/* ---- slr：弧の長さと面積から、半径・中心角 ---- */

interface Slr {
  l: Rat;
  S: Rat;
  r: Rat;
  s: Rat;
  w: 'r' | 'a';
  f: Fm;
}
const slrFig = (d: Slr, o: Partial<SecO> = {}): Scene => sec({ a: qnum(d.s) * 360, rl: 'x', bl: d.f.pi(d.l) + CM, sl: d.f.pi(d.S) + CM2, ids: { b: 'i0', s: 'i1' }, ...o });
export const slrK: Def<Slr> = {
  kind: {
    k: 'slr',
    name: '弧と面積から半径',
    group: '逆に求める',
    sub: '半径のあと中心角も',
    form: '弧の長さ {0} cm、\n面積 {1} cm² の\nおうぎ形の{a}',
    f: [PI('弧の長さ'), PI('面積')],
    o: [{ name: '求めるもの', items: [{ v: 'r', t: '半径' }, { v: 'a', t: '中心角' }] }],
    ex: [vals('slr', ['6π', '27π'], ['r']), vals('slr', ['4π', '12π'], ['a']), vals('slr', ['5π', '15π'], ['r'])],
    note: 'π のキーで $6π$ のように打つ',
  },
  read: (v) => {
    const l = rPi(v, 0, '弧の長さ'),
      S = rPi(v, 1, '面積'),
      f = new Fm(decOf(v)),
      r = qdiv(dbl(S), l);
    const s = qdiv(l, dbl(r));
    if (qnum(s) >= 1) throw no(`この数だと、半径が ${f.t(r)}cm になり、弧が円1周より長くなります。面積を大きくするか、弧を短くしてください`);
    return { l, S, r, s, w: rOpt(v, 0, ['r', 'a']), f };
  },
  text: (d) => `弧${d.f.tpi(d.l)}cm、面積${d.f.tpi(d.S)}cm²のおうぎ形の${d.w === 'r' ? '半径' : '中心角'}`,
  ask: (d) => ({ text: `弧の長さ $${d.f.pi(d.l)}$ cm、面積 $${d.f.pi(d.S)}${CM2}$ のおうぎ形の、**${d.w === 'r' ? '半径' : '中心角'}**を求めよう。` }),
  start: (d) => (d.w === 'r' ? 'おうぎ形の半径を求める' : 'まず半径、それから中心角を求める'),
  fig: (d) => slrFig(d),
  solve(d) {
    const { l, S, r, s, w, f } = d,
      b = steps(),
      Ls = f.pi(l),
      Ss = f.pi(S),
      h = half(l),
      H = f.pi(h),
      R = f.n(r);
    b.start([], { label: '問題の図', desc: 'わかっているのは、#b{弧の長さ}と#c{面積}。半径を $#a{x}$ cm とする', goal: slrK.start(d), fig: slrFig(d) });
    b.add(eq(`[1/2]×#b{${Ls}}×#a{x}`, `#c{${Ss}}`), {
      label: '面積の式をつくる',
      goal: 'S = ½ℓr を使って、方程式にする',
      desc: '$\\S=[1/2]ℓr$ に、わかっている弧と面積を入れる',
      fig: slrFig(d, { hot: 's' }),
      why: whyHalf(l, r, qnum(s) * 360, f),
      quiz: ask2('方程式は、どれ？', `[1/2]×${Ls}×x=${Ss}`, [
        [`${Ls}×x=${Ss}`, '$[1/2]$ が、ぬけているよ'],
        [`[1/2]×${Ss}×x=${Ls}`, '弧と面積が、入れかわっているよ'],
        [`π×x^2=${Ss}`, 'それは、円全体の面積の式だよ'],
      ]),
    });
    b.add(eq(`#b{${H}}#a{x}`, `#c{${Ss}}`), {
      label: '左辺を計算する',
      goal: 'x の前の数を、1つにまとめる',
      desc: `$[1/2]×${Ls}=${H}$`,
      quiz: ask2('左辺を計算すると？', `${H}x=${Ss}`, [
        [`${f.pi(dbl(l))}x=${Ss}`, '2をかけるのではなく、$[1/2]$ をかけるよ'],
        [`${Ls}x=${Ss}`, '$[1/2]$ も、いっしょに計算しよう'],
        [`${f.n(h)}x=${Ss}`, 'π を忘れないように'],
      ]),
    });
    b.add(eq('#a{x}', `${H.includes('[') ? `${Ss}÷${H}` : `[${Ss}/${H}]`}=#a{${R}}`), {
      label: H.length > 6 ? '両辺を同じ数でわる' : `両辺を${f.tpi(h)}でわる`,
      goal: 'x だけにする',
      desc: `π が約分で消えて、$${f.n(S)}÷${f.n(h)}=${R}$`,
      badge: `÷${H.includes('[') ? '"同じ数"' : H}`.replace(/"/g, ''),
      fig: slrFig(d, { rl: R + CM, hot: 'r' }),
      why: why('なぜ、π もいっしょにわるの？', '$x$ にかかっている数を、全部なくしたいから。π も数なので、分母と分子で約分できる。', [{ lines: [eq(`${H}x`, Ss), eq('x', `${f.n(S)}÷${f.n(h)}`)], note: '両辺から π が消えて、ふつうの数のわり算になる' }]),
      quiz: ask('半径は、どれ？', R, [
        [f.n(half(r)), '左辺の $[1/2]$ は、もう計算してあるよ'],
        [f.n(dbl(r)), 'わる数を、もう一度見てみよう'],
        [f.pi(r), 'π は、約分で消えるよ'],
      ]),
    });
    const chk = `$[1/2]×${Ls}×${R}=${Ss}$。問題の面積と同じになる！`;
    if (w === 'r') return b.done({ answer: `$${R}${CM}$`, check: chk, doneGoal: '半径が求められた！' });
    const a = qmul(R360, s),
      A = f.n(a),
      all = dbl(r);
    const fg = (o: Partial<SecO>): Scene => slrFig(d, { rl: R + CM, sl: undefined, ...o });
    b.add(eq('"割合"', `[#b{${Ls}}/2π×#a{${R}}]=[${Ls}/${f.pi(all)}]=#e{${frMx(s)}}`), {
      label: '円の何分のいくつか調べる',
      goal: '弧が、円周のどれだけかを調べる',
      desc: `円周は $2π×${R}=${f.pi(all)}$。弧は、その $#e{${frMx(s)}}$`,
      fresh: true,
      fig: fg({ whole: 'len', parts: partsOf(s) }),
      why: whyRatio('弧の長さ'),
      quiz: ask('弧は、円周の何分のいくつ？', frMx(s), [
        [frMx(qdiv(l, r)), 'くらべる相手は、半径ではなく円周だよ'],
        [frMx(qdiv(s, Q(2))), '円周は $2πr$。半径を入れて、計算してみよう'],
        [frMx(qmul(s, Q(2))), '円周は「直径×π」だよ'],
      ]),
    });
    b.add(eq('"中心角"', `360°×${frMx(s)}=#e{${A}°}`), {
      label: '中心角を求める',
      goal: '1まわりの 360° に、割合をかける',
      desc: `1まわり $360°$ の $${frMx(s)}$ だから、$#e{${A}°}$`,
      fresh: true,
      fig: fg({ al: `${A}°`, hot: 'a' }),
      why: why('なぜ、360° に割合をかけるの？', '弧が円周の何分のいくつかと、中心角が1まわりの何分のいくつかは、**同じ割合**になる。', [{ lines: [eq('[a/360]', `[${Ls}/${f.pi(all)}]`), eq('a', `360×${frMx(s)}`)] }]),
      quiz: ask('中心角は、どれ？', `${A}°`, [
        [`${f.n(half(a))}°`, 'もとにするのは、360° だよ'],
        [`${f.n(Q(360 - Math.round(qnum(a))))}°`, 'それは、残りのほうの角だよ'],
      ]),
    });
    return b.done({ answer: `$${A}°$`, check: `半径 $${R}$ cm、中心角 $${A}°$ で弧を求めると、$2π×${R}×${frMx(s)}=${Ls}$。問題の弧の長さと同じ！`, doneGoal: '中心角が求められた！' });
  },
};
/* ---- sla：面積と半径から、弧の長さ ---- */

interface Sla {
  r: Rat;
  S: Rat;
  s: Rat;
  f: Fm;
}
const slaFig = (d: Sla, o: Partial<SecO> = {}): Scene => sec({ a: qnum(d.s) * 360, rl: d.f.n(d.r) + CM, bl: 'x', sl: d.f.pi(d.S) + CM2, ids: { r: 'i0', s: 'i1' }, ...o });
export const slaK: Def<Sla> = {
  kind: {
    k: 'sla',
    name: '面積と半径から弧',
    group: '逆に求める',
    sub: '中心角がなくても出せる',
    form: '半径 {0} cm、面積 {1} cm² の\nおうぎ形の弧の長さ',
    f: [LEN('半径'), PI('面積')],
    ex: [vals('sla', [6, '15π']), vals('sla', [9, '27π']), vals('sla', [5, '10π'])],
    note: '面積は $15π$ のように、π をつけて打つ',
  },
  read: (v) => {
    const r = rLen(v, 0, '半径'),
      S = rPi(v, 1, '面積'),
      f = new Fm(decOf(v)),
      s = qdiv(S, sq(r));
    if (qnum(s) >= 1) throw no(`半径 ${f.t(r)}cm の円の面積は ${f.tpi(sq(r))}cm²。おうぎ形の面積は、それより小さくしてください`);
    return { r, S, s, f };
  },
  text: (d) => `半径${d.f.t(d.r)}cm、面積${d.f.tpi(d.S)}cm²のおうぎ形の弧の長さ`,
  ask: (d) => ({ text: `半径 $${d.f.n(d.r)}$ cm、面積 $${d.f.pi(d.S)}${CM2}$ のおうぎ形の、**弧の長さ**を求めよう。` }),
  start: () => 'おうぎ形の弧の長さを求める',
  fig: (d) => slaFig(d),
  solve(d) {
    const { r, S, s, f } = d,
      b = steps(),
      R = f.n(r),
      Ss = f.pi(S),
      h = half(r),
      H = f.n(h),
      l = qdiv(dbl(S), r),
      Ls = f.pi(l),
      one = qeq(h, Q(1));
    b.start([], { label: '問題の図', desc: 'わかっているのは、#a{半径}と#c{面積}。弧の長さを $#b{x}$ cm とする', goal: slaK.start(d), fig: slaFig(d) });
    b.add(eq(`[1/2]×#b{x}×#a{${R}}`, `#c{${Ss}}`), {
      label: '面積の式をつくる',
      goal: 'S = ½ℓr を使って、方程式にする',
      desc: '$\\S=[1/2]ℓr$ に、わかっている面積と半径を入れる',
      fig: slaFig(d, { hot: 's' }),
      why: whyHalf(l, r, qnum(s) * 360, f),
      quiz: ask2('方程式は、どれ？', `[1/2]×x×${R}=${Ss}`, [
        [`x×${R}=${Ss}`, '$[1/2]$ が、ぬけているよ'],
        [`[1/2]×x×${f.sq(r)}=${Ss}`, '半径をかけるのは、1回だけだよ'],
        [`2π×x=${Ss}`, 'それは、円周の式の形だよ'],
      ]),
    });
    b.add(eq(`${one ? '' : H}#b{x}`, `#c{${Ss}}`), {
      label: '左辺を計算する',
      goal: 'x の前の数を、1つにまとめる',
      desc: `$[1/2]×${R}=${H}$`,
      quiz: ask2('左辺を計算すると？', `${one ? '' : H}x=${Ss}`, [
        [`${f.n(dbl(r))}x=${Ss}`, '2をかけるのではなく、$[1/2]$ をかけるよ'],
        [`${R}x=${Ss}`, '$[1/2]$ も、いっしょに計算しよう'],
        [`${H}πx=${Ss}`, 'π は、右辺だけにあるよ'],
      ]),
    });
    if (!one)
      b.add(eq('#b{x}', `${H.includes('[') ? `${Ss}÷${H}` : `[${Ss}/${H}]`}=#b{${Ls}}`), {
        label: H.length > 6 ? '両辺を同じ数でわる' : `両辺を${f.t(h)}でわる`,
        goal: 'x だけにする',
        desc: `$${f.n(S)}÷${H}=${f.n(l)}$。π は、そのまま残る`,
        badge: `÷${H.includes('[') ? '同じ数' : H}`,
        fig: slaFig(d, { bl: Ls + CM, hot: 'b' }),
        why: why('なぜ、π は消えないの？', `わる数の $${H}$ には、π がついていない。π は文字と同じに考えて、前の数だけをわる。`, [{ lines: [eq(`${Ss}÷${H}`, `(${f.n(S)}÷${H})×π`), eq('', Ls)], note: '$6x÷3=2x$ と、同じしくみ。弧の長さは「円周の一部」なので、答えにも π がつく' }]),
        quiz: ask('弧の長さは、どれ？', Ls, [
          [f.pi(half(l)), '左辺の $[1/2]$ は、もう計算してあるよ'],
          [f.n(l), 'π をつけ忘れているよ'],
          [f.pi(dbl(l)), 'わる数を、もう一度見てみよう'],
        ]),
      });
    return b.done({
      answer: `$${Ls}${CM}$`,
      check: `割合で求めてみる。面積は円全体 $${f.pi(sq(r))}$ の $${frMx(s)}$ だから、弧は $${f.pi(dbl(r))}×${frMx(s)}=${Ls}$。同じ答え！`,
      doneGoal: '弧の長さが求められた！',
    });
  },
};
export const BACK: Def[] = [cenK, radK, slK, slrK, slaK];
export const isWhole = qint;
