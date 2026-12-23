/* レベル1「合同な図形」：対応する頂点・辺・角。
 *   corr 三角形の辺の長さ、corra 三角形の角の大きさ、quad 四角形、name ≡ で表す、same 重ねて合同か調べる
 *
 * いちばん多いまちがいは「図で同じ場所にある辺」を答えてしまうこと。だから、2つめの図形は回したり裏返したりしておき、
 * 頂点の名前の順で読む → 重ねて確かめる、の順に進む。対応する頂点は、式でも図でも同じ色にする。 */
import { Q, qadd, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { area, centroid, lerpP, type P2 } from '../../figure/geom.ts';
import { ang, dotp, gridEl, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, type Builder } from '../../kit/build.ts';
import { left, say } from '../../kit/line.ts';
import { carryTo } from '../../kit/proof.ts';
import type { FieldDef, Kind } from '../../kit/theme.ts';
import { nodesStr, rInt, rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { plain } from '../../math/m.ts';
import { titled, type Job, type Part } from './job.ts';
import { FW, ease, lay, laid, moved, placeTwo, quadFine, quadOf, shapeEls, sheet, triOf, triOfAngles, unlay, type AngMark, type Shape2, type SideMark, type Turn } from './two.ts';

export const G_SHAPE = '合同な図形';
const PC: readonly Pen[] = ['a', 'b', 'c', 'd'];
const LEN: FieldDef = { name: '辺の長さ', ops: '.', size: 's' };
const DEG: FieldDef = { name: '角の大きさ', ops: '.', size: 's' };
const TURN = {
  name: '2つめの図形の向き',
  items: [
    { v: 'turn', t: '回してある' },
    { v: 'flip', t: '裏返してある' },
    { v: 'same', t: 'そのまま' },
  ],
};
const HOW: Record<Turn, string> = { same: 'ずらす', turn: '回す', flip: '裏返す' };

/** 数を式の記法で（小数はそのまま小数で） */
const nn = (q: Rat): string => nMx(q, true);
const raw = (v: Vals, i: number): string => nodesStr(v.f[i]);
const deg = (s: string): string => `${s}°`;

/* ---------------- 2つの図形の1問に共通なもの ---------------- */

interface Pair {
  a: Shape2;
  b: Shape2;
  h: number;
  /** 図の読み上げ */
  alt: string;
  /** '△' か '四角形' */
  pre: string;
  turn: Turn;
  /** 辺・角の印（はじめから図に書いてあるもの） */
  sa?: (SideMark | null)[];
  sb?: (SideMark | null)[];
  ga?: (AngMark | null)[];
  gb?: (AngMark | null)[];
}
const colored = (nm: readonly string[], n: number): string => nm.map((x, i) => (i < n ? `#${PC[i]}{${x}}` : x)).join('');
/** △ABC≡△EFD を、はじめの n 文字だけ色をつけて */
const congMx = (T: Pair, n: number = 9): string => `${T.pre}${colored(T.a.nm, n)}≡${T.pre}${colored(T.b.nm, n)}`;
const pairsMx = (T: Pair, n: number, sep: string = '、'): string => T.a.nm.slice(0, n).map((x, i) => `#${PC[i]}{${x}}と#${PC[i]}{${T.b.nm[i]}}`).join(sep);
const pairsTx = (T: Pair): string => T.a.nm.map((x, i) => `$${x}$ と $${T.b.nm[i]}$`).join('、');
/** 色をつけた頂点の数だけ変えた図 */
const withPens = (s: Shape2, n: number): Shape2 => ({ ...s, vp: s.nm.map((_, i) => (i < n ? PC[i] : undefined)) });

function view(T: Pair, o: { n?: number; hot?: number; sa?: (SideMark | null)[]; sb?: (SideMark | null)[]; ga?: (AngMark | null)[]; gb?: (AngMark | null)[]; tail?: string } = {}): Scene {
  const n = o.n ?? 9;
  const A: Shape2 = { ...withPens(T.a, n), s: o.sa ?? T.sa, g: o.ga ?? T.ga },
    B: Shape2 = { ...withPens(T.b, n), s: o.sb ?? T.sb, g: o.gb ?? T.gb };
  const els = [...shapeEls('p', A), ...shapeEls('q', B)];
  if (o.hot !== undefined) for (const [id, s] of [['hp', T.a], ['hq', T.b]] as const) els.push(dotp(id, s.ps[o.hot], { pen: PC[o.hot], r: 5, hot: true }));
  return sheet(T.h, `${T.alt}${o.tail ? `。${o.tail}` : ''}`, els);
}
const bareOf = (T: Pair): [Shape2, Shape2] => [{ ...withPens(T.a, 9), pen: 'a', fill: 0.16 }, { ...withPens(T.b, 9), pen: 'b', fill: 0.2 }];
const over = (T: Pair): Scene => laid(T.h, `重ねたところ。${T.alt}`, ...bareOf(T));

/** 対応する頂点を、1番目・2番目…の順に読む */
function readPairs(b: Builder, T: Pair, ask: number): void {
  const { nm: na } = T.a,
    { nm: nb } = T.b;
  /* 図で同じ場所に見える頂点・アルファベットの順で同じ頂点を、まちがいの候補にする */
  const alpha = [...nb].sort();
  b.group({
    label: '対応する頂点を読む',
    goal: 'どの頂点どうしが重なるかを読む',
    desc: `≡ の左と右で、**同じ順番** の頂点が対応する。${pairsTx(T)}`,
    quiz: choose(
      `頂点 $${na[ask]}$ に対応する頂点は、どれ？`,
      `$${nb[ask]}$`,
      [alpha[ask], ...nb].map((x): [string, string] => [`$${x}$`, x === alpha[ask] ? 'アルファベットの順ではなく、≡ の式の順番で見よう' : `$${na[ask]}$ は、左の図形の名前の ${ask + 1}番目。右も ${ask + 1}番目を見よう`]),
    ),
  });
  na.forEach((x, i) =>
    b.step([left(congMx(T, i + 1)), left(pairsMx(T, i + 1))], {
      label: `${i + 1}番目どうし`,
      desc: `$${x}$ は左の ${i + 1}番目。右の ${i + 1}番目は $${nb[i]}$。だから $${x}$ と $${nb[i]}$ が対応する`,
      fig: view(T, { n: i + 1, hot: i }),
      ...(i === na.length - 1
        ? {
            why: {
              title: 'なぜ、書いてある順で分かるの？',
              rule: '「≡」を使うときは、**対応する頂点を同じ順に書く** と決めてあるから。順番が、そのまま対応の表になる。',
              blocks: [{ play: [view(T), over(T)], note: `重ねると、${pairsTx(T)} が同じ場所にくる` }],
              warn: '図の見た目で「同じ場所にあるから」と決めると、まちがえやすい。名前の順で見よう。',
            },
          }
        : {}),
    }),
  );
}
/** 重ねて確かめる */
function overlay(b: Builder, T: Pair): void {
  const [A, B] = bareOf(T);
  b.add([left(pairsMx(T, 9))], {
    label: '重ねて確かめる',
    goal: '2つの図形を、重ねてみる',
    desc: `右の図形を${T.turn === 'same' ? '**ずらす**' : T.turn === 'turn' ? '**回して** ずらす' : '**裏返して** ずらす'}と、ぴったり重なる。同じ色の頂点が、同じ場所にくる`,
    fig: over(T),
    tween: lay(T.h, `重ねていくところ。${T.alt}`, A, B),
    ms: 2300,
    why: {
      title: T.turn === 'same' ? '「合同」って、どういうこと？' : 'なぜ、向きがちがっても合同なの？',
      rule: `合同は、**形も大きさも同じ** で、ぴったり重なること。${T.turn === 'same' ? 'ずらす' : HOW[T.turn]}だけなら、長さも角も変わらない。`,
      blocks: [{ play: [sheet(T.h, `${T.alt}`, [...shapeEls('p', A), ...shapeEls('q', B)]), over(T)], note: 'タップで、もう一度重ねてみよう' }],
      warn: T.turn === 'flip' ? '裏返した図形も合同。左右が反対なので、辺を取りちがえやすい。' : '向きがちがうと、同じ形に見えないことがある。頂点の名前の順で見よう。',
    },
  });
}
/** もとの場所にもどす動き */
const backTo = (T: Pair, o: Parameters<typeof view>[1]): ((t: number) => Scene) => {
  const n = 9;
  const [A, B] = bareOf(T);
  return unlay(T.h, T.alt, A, B, { a: { ...withPens(T.a, n), s: o?.sa ?? T.sa, g: o?.ga ?? T.ga }, b: { ...withPens(T.b, n), s: o?.sb ?? T.sb, g: o?.gb ?? T.gb } });
};

/** 名前のならびかえ（'efd' なら A→E、B→F、C→D） */
const LETTERS = ['efd', 'fde', 'def', 'edf', 'dfe', 'fed'];
const letterOpt = { name: '2つめの三角形の頂点の順', items: LETTERS.map((v) => ({ v, t: v.toUpperCase() })) };
const lettersOf = (v: Vals, i: number): string[] => [...rOpt(v, i, LETTERS).toUpperCase()];

/* ---------------- corr：三角形の辺の長さ ---------------- */

const corr: Part = {
  kind: {
    k: 'corr',
    name: '対応する辺の長さ',
    group: G_SHAPE,
    sub: '△ABC≡△DEF で、辺の長さ',
    form: '△ABC≡△{a} で、\nAB＝{0} cm、BC＝{1} cm、\nCA＝{2} cm。\n{b} の長さは？\n（右の三角形は {c}）',
    f: [
      { ...LEN, name: 'AB' },
      { ...LEN, name: 'BC' },
      { ...LEN, name: 'CA' },
    ],
    o: [letterOpt, { name: '長さを求める辺', items: [{ v: 'de', t: '辺 DE' }, { v: 'ef', t: '辺 EF' }, { v: 'fd', t: '辺 FD' }] }, TURN],
    ex: [vals('corr', [4, 5, 6], ['efd', 'de', 'turn']), vals('corr', [3, 6, 5], ['dfe', 'ef', 'flip']), vals('corr', ['2.5', 4, 3], ['fde', 'fd', 'turn'])],
    note: '長さと、頂点の順を変えてみよう',
    preview: (v) => view(corrOf(v).T, { n: 0 }),
  },
  read: (v) => corrJob(v),
};
function corrOf(v: Vals): { T: Pair; L: string[]; ask: string } {
  const Lq = [0, 1, 2].map((i) => rNum(v.f[i], ['AB', 'BC', 'CA'][i], { pos: true, max: 999 })),
    L = [0, 1, 2].map((i) => raw(v, i));
  const x = Lq.map(qnum);
  const m = Math.max(...x);
  if (2 * m >= x[0] + x[1] + x[2] - 1e-9) throw new UserError('この3つの長さでは、三角形ができません。いちばん長い辺は、残りの2つの辺の和より短くしてください');
  const nb = lettersOf(v, 0),
    ask = rOpt(v, 1, ['de', 'ef', 'fd']).toUpperCase(),
    turn = rOpt(v, 2, ['turn', 'flip', 'same']);
  const t = triOf(x[0], x[1], x[2]);
  const i = sideAt(nb, ask);
  const T = trianglePair(t.ps, nb, turn, [L.map((s) => `${s}'cm'`), [0, 1, 2].map((j) => (j === i ? `${L[j]}'cm'` : null))]);
  T.alt = `合同な △ABC と △${nb.join('')}。AB ${plain(L[0])} cm、BC ${plain(L[1])} cm、CA ${plain(L[2])} cm${t.exact ? '' : '（図の形は、見やすく直してある）'}`;
  T.sa = L.map((s) => ({ t: `${s}'cm'` }));
  T.sb = [0, 1, 2].map((j) => (j === i ? { t: '？', pen: 'e' } : null));
  return { T, L, ask };
}
/** 名前 'DE' の辺が、何番目の辺か（頂点 i と i+1 の間） */
const sideAt = (nm: readonly string[], s: string): number => {
  const [i, j] = [...s].map((c) => nm.indexOf(c));
  return (i + 1) % nm.length === j ? i : j;
};
function trianglePair(ps: P2[], nb: string[], turn: Turn, tags?: (string | null)[][]): Pair {
  const h = 176;
  const [a, b] = placeTwo(ps, moved(ps, turn), h, { m: 32, top: 32, ...(tags ? { tags } : {}) });
  return { a: { ps: a, nm: ['A', 'B', 'C'] }, b: { ps: b, nm: nb }, h, alt: '', pre: '△', turn };
}
function corrJob(v: Vals): Job {
  const { T, L, ask } = corrOf(v);
  const na = T.a.nm,
    nb = T.b.nm;
  const [x, y] = [...ask].map((c) => nb.indexOf(c));
  const mate = na[x] + na[y],
    i = sideAt(nb, ask),
    given = ['AB', 'BC', 'CA'][i];
  const tri = `△${na.join('')}≡△${nb.join('')}`;
  return {
    text: titled(`${tri}、${['AB', 'BC', 'CA'].map((s, j) => `${s}＝${plain(L[j])}`).join('、')}（cm）のときの辺 ${ask}`, `${tri}、3辺が ${L.map((s) => plain(s)).join('、')}（cm）のときの辺 ${ask}`, `${tri} の、辺 ${ask} の長さ`),
    ask: { text: `$${tri}$ で、$AB=${L[0]}$ cm、$BC=${L[1]}$ cm、$CA=${L[2]}$ cm。\n辺 $${ask}$ の長さを求めよう。` },
    start: `辺 ${ask} の長さを求める`,
    solve() {
      const b = steps();
      b.start([left(congMx(T, 0))], { label: '問題を読む', goal: `辺 ${ask} の長さを求める`, desc: `「≡」は、合同の記号。2つの三角形は、**形も大きさも同じ**${T.turn === 'same' ? '' : '。右は、向きを変えてある'}`, fig: view(T, { n: 0 }) });
      readPairs(b, T, x);
      overlay(b, T);
      const mark = (hot: boolean): Parameters<typeof view>[1] => ({
        sa: L.map((s, j) => ({ t: `${s}'cm'`, ...(j === i ? { pen: 'e' as Pen, line: true, hot } : {}) })),
        sb: [0, 1, 2].map((j) => (j === i ? { t: '？', pen: 'e' as Pen, line: true, hot } : null)),
      });
      const only: Parameters<typeof view>[1] = { sb: [0, 1, 2].map((j) => (j === i ? { t: '？', pen: 'e' as Pen, line: true, hot: true } : null)) };
      b.group({
        label: '対応する辺を見つける',
        goal: `辺 ${ask} が、どの辺と重なるか決める`,
        desc: `$${ask}$ の両はしは $${nb[x]}$ と $${nb[y]}$。対応するのは $${na[x]}$ と $${na[y]}$ だから、辺 $${mate}$`,
        quiz: choose(
          `辺 $${ask}$ に対応する辺は、どれ？`,
          `辺 $${given}$`,
          [
            [`辺 $${['AB', 'BC', 'CA'][['DE', 'EF', 'FD'].indexOf(ask)]}$`, 'アルファベットの順で決めていないかな？ 両はしの頂点が、それぞれどこに対応するかを見よう'],
            ...['AB', 'BC', 'CA'].map((s): [string, string] => [`辺 $${s}$`, `$${nb[x]}$ と $${nb[y]}$ に対応する頂点は、どれとどれかな？`]),
          ],
        ),
      });
      b.step([left(`辺 #e{${ask}} の両はし`), left(`#${PC[x]}{${nb[x]}}→#${PC[x]}{${na[x]}}、#${PC[y]}{${nb[y]}}→#${PC[y]}{${na[y]}}`)], {
        label: '両はしの頂点を見る',
        desc: `辺 $${ask}$ の両はしの頂点を、対応する頂点に読みかえる`,
        fig: view(T, only),
        tween: backTo(T, only),
        ms: 1700,
      });
      b.step([left(`#e{${ask}}=#e{${mate}}`)], {
        label: '対応する辺',
        desc: `だから、辺 $${ask}$ に対応するのは、辺 $${mate}$${mate === given ? '' : `（$${mate}$ と $${given}$ は、同じ辺）`}`,
        fig: view(T, mark(true)),
        why: {
          title: 'なぜ、対応する辺は等しいの？',
          rule: `合同な図形は、ぴったり重なる。辺 $${ask}$ と辺 $${given}$ は **同じ場所に重なる** から、長さも同じ。`,
          blocks: [{ play: [view(T, mark(false)), over(T)], note: `重ねると、$${nb[x]}$ は $${na[x]}$ に、$${nb[y]}$ は $${na[y]}$ に重なる` }],
          warn: '図で「右がわにある辺どうし」のように、場所で決めない。右の三角形は、向きを変えてあるかもしれない。',
        },
      });
      b.add([left(`#e{${ask}}=${mate}=#e{${L[i]}'cm'}`)], {
        label: '長さを答える',
        goal: '対応する辺の長さから答える',
        desc: `対応する辺の長さは等しい。$${given}=${L[i]}$ cm だから、$${ask}$ も $${L[i]}$ cm`,
        fig: view(T, { sa: mark(false)!.sa, sb: [0, 1, 2].map((j) => (j === i ? { t: `${L[i]}'cm'`, pen: 'e' as Pen, line: true, hot: true } : null)) }),
        quiz: choose(`辺 $${ask}$ の長さは？`, `$${L[i]}$ cm`, L.map((s, j): [string, string] => [`$${s}$ cm`, `それは、辺 $${['AB', 'BC', 'CA'][j]}$ の長さだよ`])),
      });
      const others = [0, 1, 2].filter((j) => j !== i);
      return b.done({
        answer: `$${ask}=${L[i]}$ cm`,
        check: `ほかの辺も同じように読むと、${others.map((j) => `$${nb[j]}${nb[(j + 1) % 3]}=${na[j]}${na[(j + 1) % 3]}=${L[j]}$ cm`).join('、')}。3組の辺が、1つずつ組になっている。`,
        doneGoal: `辺 ${ask} の長さが分かった！`,
      });
    },
  };
}

/* ---------------- corra：三角形の角の大きさ ---------------- */

const corra: Part = {
  kind: {
    k: 'corra',
    name: '対応する角の大きさ',
    group: G_SHAPE,
    sub: '△ABC≡△DEF で、角の大きさ',
    form: '△ABC≡△{a} で、\n∠A＝{0}°、∠B＝{1}°。\n{b} の大きさは？\n（右の三角形は {c}）',
    f: [
      { ...DEG, name: '∠A' },
      { ...DEG, name: '∠B' },
    ],
    o: [letterOpt, { name: '大きさを求める角', items: [{ v: 'dd', t: '∠D' }, { v: 'ee', t: '∠E' }, { v: 'ff', t: '∠F' }] }, TURN],
    ex: [vals('corra', [70, 50], ['efd', 'ee', 'turn']), vals('corra', [48, 62], ['efd', 'dd', 'flip']), vals('corra', [45, 95], ['dfe', 'ff', 'turn'])],
    note: '2つの角から、残りの角も分かる',
    preview: (v) => view(corraOf(v).T, { n: 0 }),
  },
  read: (v) => corraJob(v),
};
function corraOf(v: Vals): { T: Pair; q: Rat[]; s: string[]; ask: string } {
  const A = rNum(v.f[0], '∠A', { pos: true, max: 178, noFrac: true }),
    B = rNum(v.f[1], '∠B', { pos: true, max: 178, noFrac: true });
  const C = qsub(Q(180), qadd(A, B));
  if (qnum(C) <= 0) throw new UserError('∠A と ∠B の和が 180° より小さくなるようにしてください（三角形の3つの角の和は 180° です）');
  const nb = lettersOf(v, 0),
    ask = rOpt(v, 1, ['dd', 'ee', 'ff'])[0].toUpperCase(),
    turn = rOpt(v, 2, ['turn', 'flip', 'same']);
  const t = triOfAngles(qnum(A), qnum(B), 38);
  const T = trianglePair(t.ps, nb, turn);
  const s = [raw(v, 0), raw(v, 1), nn(C)];
  T.alt = `合同な △ABC と △${nb.join('')}。角 A ${plain(s[0])}°、角 B ${plain(s[1])}°${t.exact ? '' : '（図の角は、見やすく直してある）'}`;
  T.ga = [{ t: deg(s[0]) }, { t: deg(s[1]) }, null];
  const i = nb.indexOf(ask);
  T.gb = [0, 1, 2].map((j) => (j === i ? { t: '？', pen: 'e' } : null));
  return { T, q: [A, B, C], s, ask };
}
function corraJob(v: Vals): Job {
  const { T, s, q, ask } = corraOf(v);
  const na = T.a.nm,
    nb = T.b.nm,
    i = nb.indexOf(ask);
  const tri = `△${na.join('')}≡△${nb.join('')}`;
  return {
    text: `${tri}、∠A＝${plain(s[0])}°、∠B＝${plain(s[1])}° のときの ∠${ask}`,
    ask: { text: `$${tri}$ で、$∠A=${s[0]}°$、$∠B=${s[1]}°$。\n$∠${ask}$ の大きさを求めよう。` },
    start: `∠${ask} の大きさを求める`,
    solve() {
      const b = steps();
      b.start([left(congMx(T, 0))], { label: '問題を読む', goal: `∠${ask} の大きさを求める`, desc: `「≡」は、合同の記号。2つの三角形は、**形も大きさも同じ**${T.turn === 'same' ? '' : '。右は、向きを変えてある'}`, fig: view(T, { n: 0 }) });
      readPairs(b, T, i);
      overlay(b, T);
      const third = i === 2;
      const ga = (hot: boolean, val: boolean): (AngMark | null)[] => [0, 1, 2].map((j) => (j === i ? { t: j < 2 || val ? deg(s[j]) : '？', pen: 'e' as Pen, hot } : j < 2 ? { t: deg(s[j]) } : null));
      const gb = (hot: boolean, val: boolean): (AngMark | null)[] => [0, 1, 2].map((j) => (j === i ? { t: val ? deg(s[j]) : '？', pen: 'e' as Pen, hot } : null));
      b.add([left(`#${PC[i]}{${ask}}→#${PC[i]}{${na[i]}}`), left(`#e{∠${ask}}=#e{∠${na[i]}}`)], {
        label: '対応する角を見つける',
        goal: `∠${ask} が、どの角と重なるか決める`,
        desc: `頂点 $${ask}$ に対応するのは $${na[i]}$。だから、$∠${ask}$ に対応するのは $∠${na[i]}$`,
        fig: view(T, { ga: ga(true, false), gb: gb(true, false) }),
        tween: backTo(T, { ga: ga(true, false), gb: gb(true, false) }),
        ms: 1700,
        quiz: choose(
          `$∠${ask}$ に対応する角は、どれ？`,
          `$∠${na[i]}$`,
          [
            [`$∠${'ABC'['DEF'.indexOf(ask)]}$`, 'アルファベットの順ではなく、≡ の式の順番で見よう'],
            ...na.map((x): [string, string] => [`$∠${x}$`, `頂点 $${ask}$ は、右の三角形の名前の何番目かな？`]),
          ],
        ),
        why: {
          title: 'なぜ、対応する角は等しいの？',
          rule: `合同な図形は、ぴったり重なる。$∠${ask}$ と $∠${na[i]}$ は **同じ場所に重なる** から、大きさも同じ。`,
          blocks: [{ play: [view(T, { ga: ga(false, false), gb: gb(false, false) }), over(T)], note: `重ねると、$${ask}$ は $${na[i]}$ に重なる` }],
          warn: '図で同じ向きに見える角を選ばない。頂点の名前の順で見よう。',
        },
      });
      if (third) {
        const sum = nn(qadd(q[0], q[1]));
        b.group({
          label: '残りの角を求める',
          goal: `∠${na[i]} の大きさを出す`,
          desc: `三角形の3つの角の和は $180°$。$∠${na[i]}$ は、$180°$ から残りの2つをひけばよい`,
          quiz: choose(`$∠${na[i]}$ は、どうやって求める？`, '$180°$ から、残りの2つの角をひく', [
            ['$360°$ から、残りの2つの角をひく', '$360°$ は、四角形の内角の和だよ。三角形はいくつかな？'],
            [`$∠A$ と同じにする`, `$∠A$ と $∠${na[i]}$ は、同じ三角形の、べつの角だよ`],
            ['図にあてて、分度器ではかる', '図は、正確とはかぎらないよ。わかっている角から計算しよう'],
          ]),
        });
        b.step([left(`#e{∠${na[i]}}=180°-(${s[0]}°+${s[1]}°)`)], {
          label: '内角の和を使う',
          desc: `三角形の内角の和は $180°$。$∠A$ と $∠B$ をひく`,
          fig: view(T, { ga: [{ t: deg(s[0]), hot: true, pen: 'c' }, { t: deg(s[1]), hot: true, pen: 'c' }, { t: '？', pen: 'e' }], gb: gb(false, false) }),
          why: {
            title: 'なぜ、180° からひくの？',
            rule: '三角形の3つの角を合わせると、いつも一直線の $180°$ になるから。',
            blocks: [{ lines: [left('∠A+∠B+∠C=180°'), left(`∠C=180°-∠A-∠B`)], note: `$∠A$ と $∠B$ が分かっているので、$∠C$ が出る` }],
            warn: 'たし算をしてから、$180°$ からひく。1つだけひいて終わりにしない。',
          },
        });
        b.step([left(`#e{∠${na[i]}}=180°-${sum}°`)], { label: 'かっこの中を計算', desc: `$${s[0]}°+${s[1]}°=${sum}°$` });
        b.step([left(`#e{∠${na[i]}}=${s[2]}°`)], { label: 'ひき算をする', desc: `$180°-${sum}°=${s[2]}°$`, fig: view(T, { ga: ga(true, true), gb: gb(false, false) }) });
      }
      b.add([left(`#e{∠${ask}}=∠${na[i]}=#e{${s[i]}°}`)], {
        label: '角の大きさを答える',
        goal: '対応する角の大きさから答える',
        desc: `対応する角の大きさは等しい。$∠${na[i]}=${s[i]}°$ だから、$∠${ask}$ も $${s[i]}°$`,
        fig: view(T, { ga: ga(false, true), gb: gb(true, true) }),
        quiz: choose(`$∠${ask}$ の大きさは？`, `$${s[i]}°$`, [
          ...s.map((x, j): [string, string] => [`$${x}°$`, j < 2 ? `それは $∠${na[j]}$ の大きさ。$∠${ask}$ に対応する角かな？` : `それは $∠${na[2]}$ の大きさだよ`]),
          [`$${nn(qadd(q[0], q[1]))}°$`, 'それは、2つの角をたしたものだよ'],
        ]),
      });
      const all = [0, 1, 2].map((j) => `$∠${nb[j]}=${s[j]}°$`);
      return b.done({
        answer: `$∠${ask}=${s[i]}°$`,
        check: `右の三角形の3つの角は、${all.join('、')}。たすと $${s[0]}°+${s[1]}°+${s[2]}°=180°$ で、合っている。`,
        doneGoal: `∠${ask} の大きさが分かった！`,
      });
    },
  };
}

/* ---------------- quad：四角形 ---------------- */

const QASK = [
  { v: 'ef', t: '辺 EF' },
  { v: 'bc', t: '辺 BC' },
  { v: 'ee', t: '∠E' },
  { v: 'ff', t: '∠F' },
  { v: 'cc', t: '∠C' },
  { v: 'hh', t: '∠H' },
];
const quad: Part = {
  kind: {
    k: 'quad',
    name: '合同な四角形',
    group: G_SHAPE,
    sub: '両方の図に、ヒントがある',
    form: '四角形 ABCD ≡ 四角形 EFGH で、\nAB＝{0} cm、∠A＝{1}°、\n∠B＝{2}°、FG＝{3} cm、\n∠G＝{4}°。{a} は？\n（右の四角形は {b}）',
    f: [{ ...LEN, name: 'AB' }, { ...DEG, name: '∠A' }, { ...DEG, name: '∠B' }, { ...LEN, name: 'FG' }, { ...DEG, name: '∠G' }],
    o: [{ name: '求めるもの', items: QASK }, TURN],
    ex: [vals('quad', [4, 110, 75, 6, 80], ['bc', 'turn']), vals('quad', [5, 100, 70, 6, 85], ['hh', 'flip']), vals('quad', [3, 95, 85, 5, 70], ['ef', 'turn'])],
    note: '四角形の4つの角の和は 360°',
    preview: (v) => view(quadPair(v).T, { n: 0 }),
  },
  read: (v) => quadJob(v),
};
function quadPair(v: Vals): { T: Pair; ask: string; L: string[]; G: string[]; gq: Rat[] } {
  const ab = rNum(v.f[0], 'AB', { pos: true, max: 999 }),
    A = rNum(v.f[1], '∠A', { pos: true, max: 179, noFrac: true }),
    B = rNum(v.f[2], '∠B', { pos: true, max: 179, noFrac: true }),
    fg = rNum(v.f[3], 'FG', { pos: true, max: 999 }),
    C = rNum(v.f[4], '∠G', { pos: true, max: 179, noFrac: true });
  const D = qsub(Q(360), qadd(qadd(A, B), C));
  const ask = rOpt(v, 0, QASK.map((x) => x.v)),
    turn = rOpt(v, 1, ['turn', 'flip', 'same']);
  if (qnum(D) <= 0 || qnum(D) >= 180) throw new UserError('この角では、四角形になりません。∠A・∠B・∠G の和を、180° より大きく 360° より小さくしてください');
  const q = quadOf(qnum(ab), qnum(fg), qnum(A), qnum(B), qnum(C));
  if (!q) throw new UserError('この長さと角では、四角形ができません。長さか角を、少し変えてください');
  const ok = quadFine(q);
  /* 細長くて見にくい形のときは、角はそのままで、2つの長さのちがいを小さくしてかく。それでもだめなら、見本の形 */
  const even = (s: number): P2[] | null => {
    const [x, y] = [qnum(ab), qnum(fg)],
      m = (x + y) / 2;
    return quadOf(x + (m - x) * s, y + (m - y) * s, qnum(A), qnum(B), qnum(C));
  };
  const ps = ok ? q : ([0.25, 0.5, 0.75, 1].map(even).find((r) => r && quadFine(r)) ?? quadOf(5, 7, 105, 72, 80)!);
  const h = 200;
  const L = [raw(v, 0), raw(v, 3)],
    [ta, tb] = L.map((s) => `${s}'cm'`);
  /* どちらの図にも、2つの辺の長さを書くことがある */
  const [a, b] = placeTwo(ps, moved(ps, turn, 150), h, { m: 32, top: 28, tags: [[ta, tb, null, null], [ta, tb, null, null]] });
  const G = [raw(v, 1), raw(v, 2), raw(v, 4), nn(D)];
  const T: Pair = {
    a: { ps: a, nm: ['A', 'B', 'C', 'D'] },
    b: { ps: b, nm: ['E', 'F', 'G', 'H'] },
    h,
    pre: '四角形',
    turn,
    alt: `合同な四角形 ABCD と EFGH。AB ${plain(L[0])} cm、角 A ${plain(G[0])}°、角 B ${plain(G[1])}°、FG ${plain(L[1])} cm、角 G ${plain(G[2])}°${ok ? '' : '（図の形は、見やすく直してある）'}`,
  };
  T.sa = [{ t: `${L[0]}'cm'` }, ask === 'bc' ? { t: '？', pen: 'e' } : null, null, null];
  T.sb = [ask === 'ef' ? { t: '？', pen: 'e' } : null, { t: `${L[1]}'cm'` }, null, null];
  T.ga = [{ t: deg(G[0]) }, { t: deg(G[1]) }, ask === 'cc' ? { t: '？', pen: 'e' } : null, null];
  T.gb = [ask === 'ee' ? { t: '？', pen: 'e' } : null, ask === 'ff' ? { t: '？', pen: 'e' } : null, { t: deg(G[2]) }, ask === 'hh' ? { t: '？', pen: 'e' } : null];
  return { T, ask, L, G, gq: [A, B, C, D] };
}
function quadJob(v: Vals): Job {
  const { T, ask, L, G, gq } = quadPair(v);
  const side = ask === 'ef' || ask === 'bc';
  /* 何番目の辺・角か */
  const i = side ? (ask === 'ef' ? 0 : 1) : 'EFGH'.indexOf(ask[0].toUpperCase()) >= 0 ? 'EFGH'.indexOf(ask[0].toUpperCase()) : 2;
  const me = side ? ask.toUpperCase() : `∠${ask[0].toUpperCase()}`;
  const mate = side ? (ask === 'ef' ? 'AB' : 'FG') : ask === 'cc' ? '∠G' : `∠${'ABCD'[i]}`;
  const val = side ? `${L[i]}'cm'` : deg(G[i]);
  const valT = side ? `$${L[i]}$ cm` : `$${G[i]}°$`;
  const last = ask === 'hh';
  const kind = side ? '辺' : '角';
  return {
    text: titled(`四角形ABCD≡EFGH で、${side ? `辺 ${me} の長さ` : `${me} の大きさ`}（${[...L, ...G.slice(0, 3).map((x) => `${x}°`)].map(plain).join('、')}）`, `四角形ABCD≡EFGH で、${side ? `辺 ${me} の長さ` : `${me} の大きさ`}`),
    ask: {
      text: `四角形 $ABCD$ ≡ 四角形 $EFGH$ で、$AB=${L[0]}$ cm、$∠A=${G[0]}°$、$∠B=${G[1]}°$、$FG=${L[1]}$ cm、$∠G=${G[2]}°$。\n${side ? `辺 $${me}$ の長さ` : `$${me}$ の大きさ`}を求めよう。`,
    },
    start: side ? `辺 ${me} の長さを求める` : `${me} の大きさを求める`,
    solve() {
      const b = steps();
      b.start([left('四角形 ABCD≡四角形 EFGH')], { label: '問題を読む', goal: side ? `辺 ${me} の長さを求める` : `${me} の大きさを求める`, desc: '合同な2つの四角形。わかっている長さや角が、**左と右に分かれて** 書いてある', fig: view(T, { n: 0 }) });
      readPairs(b, T, i);
      overlay(b, T);
      const inB = ask !== 'bc' && ask !== 'cc';
      const mk = (hot: boolean, done: boolean, both: boolean = true): Parameters<typeof view>[1] => {
        const sm = (own: boolean, base: SideMark | null | undefined): SideMark | null => ({ t: own ? (done ? val : '？') : base?.t, pen: 'e', line: true, hot });
        const am = (own: boolean, base: AngMark | null | undefined): AngMark | null => ({ t: own ? (done ? val : '？') : (base?.t ?? (last && done ? val : '？')), pen: 'e', hot });
        const put = <X,>(list: (X | null)[], f: (x: X | null) => X | null, on: boolean): (X | null)[] => list.map((x, j) => (j === i && on ? f(x) : x));
        return side
          ? { sa: put(T.sa!, (x) => sm(!inB, x), both || !inB), sb: put(T.sb!, (x) => sm(inB, x), both || inB) }
          : { ga: put(T.ga!, (x) => am(!inB, x), both || !inB), gb: put(T.gb!, (x) => am(inB, x), both || inB) };
      };
      const end = side ? `#${PC[i]}{${(inB ? T.b : T.a).nm[i]}}→#${PC[i]}{${(inB ? T.a : T.b).nm[i]}}、#${PC[i + 1]}{${(inB ? T.b : T.a).nm[i + 1]}}→#${PC[i + 1]}{${(inB ? T.a : T.b).nm[i + 1]}}` : `#${PC[i]}{${(inB ? T.b : T.a).nm[i]}}→#${PC[i]}{${(inB ? T.a : T.b).nm[i]}}`;
      const cand = side ? (inB ? ['AB', 'BC', 'CD', 'DA'] : ['FG', 'EF', 'GH', 'HE']) : (inB ? ['∠A', '∠B', '∠C', '∠D'] : ['∠G', '∠E', '∠F', '∠H']);
      b.add([left(end), left(`#e{${me}}=#e{${mate}}`)], {
        label: `対応する${kind}を見つける`,
        goal: `${side ? `辺 ${me}` : me} が、どの${kind}と重なるか決める`,
        desc: `頂点の順で読みかえると、${side ? `辺 $${me}$` : `$${me}$`} に対応するのは ${side ? `辺 $${mate}$` : `$${mate}$`}`,
        fig: view(T, mk(true, false)),
        tween: backTo(T, mk(true, false)),
        ms: 1700,
        quiz: choose(`${side ? `辺 $${me}$` : `$${me}$`} に対応する${kind}は、どれ？`, `$${mate}$`, cand.map((x): [string, string] => [`$${x}$`, '≡ の式で、何番目の頂点かを見て、読みかえよう'])),
        why: {
          title: `なぜ、対応する${kind}は等しいの？`,
          rule: `合同な図形は、ぴったり重なる。$${me}$ と $${mate}$ は **同じ場所に重なる** から、大きさも同じ。`,
          blocks: [{ play: [view(T, mk(false, false)), over(T)], note: '同じ色の頂点が重なる' }],
          warn: '左の図で分からないことが、右の図に書いてあることがある。両方の図を見よう。',
        },
      });
      if (last) {
        const s1 = nn(qadd(qadd(gq[0], gq[1]), gq[2]));
        b.group({
          label: '残りの角を求める',
          goal: '∠D の大きさを出す',
          desc: '四角形の4つの角の和は $360°$。わかっている3つをひけばよい',
          quiz: choose('$∠D$ は、どうやって求める？', '$360°$ から、残りの3つの角をひく', [
            ['$180°$ から、残りの角をひく', '$180°$ は、三角形の内角の和だよ。四角形はいくつかな？'],
            ['$∠B$ と同じにする', '向かい合う角が等しいとは、かぎらないよ'],
            ['図にあてて、分度器ではかる', '図は、正確とはかぎらないよ。わかっている角から計算しよう'],
          ]),
        });
        b.step([left(`∠C=∠G=${G[2]}°`)], {
          label: '∠C を、右から写す',
          desc: '$∠C$ は左の図に書いていない。対応する $∠G$ を見る',
          fig: view(T, { ga: [T.ga![0], T.ga![1], { t: deg(G[2]), pen: 'c', hot: true }, { t: '？', pen: 'e' }], gb: [null, null, { t: deg(G[2]), pen: 'c', hot: true }, { t: '？', pen: 'e' }] }),
        });
        b.step([left(`#e{∠D}=360°-(${G[0]}°+${G[1]}°+${G[2]}°)`)], {
          label: '内角の和を使う',
          desc: '四角形の内角の和は $360°$。$∠A$、$∠B$、$∠C$ をひく',
          fig: view(T, { ga: [{ t: deg(G[0]), pen: 'c' }, { t: deg(G[1]), pen: 'c' }, { t: deg(G[2]), pen: 'c' }, { t: '？', pen: 'e', hot: true }], gb: [null, null, T.gb![2], { t: '？', pen: 'e' }] }),
          why: {
            title: 'なぜ、360° からひくの？',
            rule: '四角形は、対角線で **2つの三角形** に分けられる。$180°×2=360°$ だから。',
            blocks: [{ fig: sheet(T.h, '対角線 AC で2つの三角形に分けた四角形', [...shapeEls('p', { ...T.a, ps: T.a.ps.map((p) => [p[0] + FW / 4, p[1]] as P2) }), seg('dg', [T.a.ps[0][0] + FW / 4, T.a.ps[0][1]], [T.a.ps[2][0] + FW / 4, T.a.ps[2][1]], { pen: 'b', w: 2.6 })]), note: '三角形が2つ分で $360°$' }],
            warn: '三角形の $180°$ と、まちがえないようにしよう。',
          },
        });
        b.step([left(`#e{∠D}=360°-${s1}°`), left(`#e{∠D}=${G[3]}°`)], {
          label: '計算する',
          desc: `3つの角の和は $${s1}°$。$360°-${s1}°=${G[3]}°$`,
          fig: view(T, { ga: [T.ga![0], T.ga![1], { t: deg(G[2]) }, { t: deg(G[3]), pen: 'e', hot: true }], gb: [null, null, T.gb![2], { t: '？', pen: 'e' }] }),
        });
      }
      const fin = mk(true, true);
      b.add([left(`#e{${me}}=${mate}=#e{${val}}`)], {
        label: '答えを書く',
        goal: `対応する${kind}から答える`,
        desc: `対応する${kind}は等しい。$${mate}$ が ${valT} だから、$${me}$ も ${valT}`,
        fig: view(T, last ? { ga: [T.ga![0], T.ga![1], { t: deg(G[2]) }, { t: deg(G[3]), pen: 'e' }], gb: [null, null, T.gb![2], { t: val, pen: 'e', hot: true }] } : fin),
        quiz: choose(`${side ? `辺 $${me}$ の長さ` : `$${me}$ の大きさ`}は？`, valT, side ? [[`$${L[1 - i]}$ cm`, `それは、辺 $${i ? 'AB' : 'FG'}$ の長さだよ`], [`$${nn(qadd(rNum(v.f[0], 'AB'), rNum(v.f[3], 'FG')))}$ cm`, '2つの長さを、たしていないかな？ 対応する辺は、1つだけだよ']] : G.map((x, j): [string, string] => [`$${x}°$`, `それは $∠${'ABCD'[j]}$ の大きさだよ`])),
      });
      return b.done({
        answer: side ? `$${me}=${L[i]}$ cm` : `$${me}=${G[i]}°$`,
        check: side
          ? `重ねると、辺 $EF$ は辺 $AB$ に、辺 $FG$ は辺 $BC$ に重なる。$EF=${L[0]}$ cm、$BC=${L[1]}$ cm で、取りちがえていない。`
          : `4つの角は $${G.map((x) => `${x}°`).join('$、$')}$。たすと $360°$ で、四角形の内角の和と合っている。`,
        doneGoal: '対応の順を使って、答えられた！',
      });
    },
  };
}

/* ---------------- name：≡ で表す ---------------- */

const NS = ['de', 'ef', 'fd'];
const nameOpt = (n: string, k: number): NonNullable<Kind['o']>[number] => ({ name: `${n} と等しい辺`, items: [...NS.slice(k), ...NS.slice(0, k)].map((v) => ({ v, t: v.toUpperCase() })) });
const name: Part = {
  kind: {
    k: 'name',
    name: '≡ を使って表す',
    group: G_SHAPE,
    sub: '等しい辺から、対応の順を決める',
    form: '△ABC と △DEF で、\nAB＝{a}\nBC＝{b}\nCA＝{c}\n合同を、記号 ≡ で表すと？\n（右の三角形は {d}）',
    f: [],
    o: [nameOpt('AB', 2), nameOpt('BC', 0), nameOpt('CA', 1), TURN],
    ex: [vals('name', [], ['fd', 'de', 'ef', 'turn']), vals('name', [], ['de', 'fd', 'ef', 'flip']), vals('name', [], ['ef', 'fd', 'de', 'turn'])],
    note: '3つとも、ちがう辺をえらぶ',
    preview: (v) => nameOf(v).fig(3),
  },
  read(v) {
    v.f = [];
    return nameJob(v);
  },
};
function nameOf(v: Vals): { T: Pair; mate: string[]; fig: (n: number, hot?: number) => Scene; marks: (n: number, hot?: number) => [(SideMark | null)[], (SideMark | null)[]] } {
  const m = [0, 1, 2].map((i) => rOpt(v, i, NS).toUpperCase());
  if (new Set(m).size < 3) throw new UserError('同じ辺が2回入っています。DE・EF・FD を、1回ずつえらんでください');
  const turn = rOpt(v, 3, ['turn', 'flip', 'same']);
  /* A は AB と CA に、B は AB と BC に、C は BC と CA に入っている */
  const common = (x: string, y: string): string => [...x].find((c) => y.includes(c))!;
  const nb = [common(m[0], m[2]), common(m[0], m[1]), common(m[1], m[2])];
  const T = trianglePair(triOf(5.2, 7, 6).ps, nb, turn);
  T.alt = `△ABC と △DEF。${['AB', 'BC', 'CA'].map((s, i) => `${s}＝${m[i]}`).join('、')}`;
  const marks = (n: number, hot?: number): [(SideMark | null)[], (SideMark | null)[]] => {
    const f = (i: number): SideMark | null => (i < n ? { tick: i + 1, pen: 'c', ...(i === hot ? { hot: true } : {}) } : null);
    return [[0, 1, 2].map(f), [0, 1, 2].map(f)];
  };
  return { T, mate: m, marks, fig: (n, hot) => view(T, { n: 0, sa: marks(n, hot)[0], sb: marks(n, hot)[1] }) };
}
function nameJob(v: Vals): Job {
  const { T, mate, fig, marks } = nameOf(v);
  const nb = T.b.nm,
    S = ['AB', 'BC', 'CA'];
  const cond = S.map((s, i) => `$${s}=${mate[i]}$`).join('、');
  /** 頂点 i をはさむ2つの辺 */
  const at = [
    [0, 2],
    [0, 1],
    [1, 2],
  ];
  return {
    text: `${S.map((s, i) => `${s}＝${mate[i]}`).join('、')} のとき、合同を ≡ で表す`,
    ask: { text: `$△ABC$ と $△DEF$ は合同で、${cond}。\nこのことを、記号「≡」を使って表そう。` },
    start: '合同を、対応する順に書く',
    solve() {
      const b = steps();
      b.start(S.map((s, i) => left(`${s}=${mate[i]}`)), { label: '問題を読む', goal: '合同を、対応する順に書く', desc: '等しい辺が、3組わかっている。図には、まだ印がついていない', fig: fig(0) });
      b.group({ label: '等しい辺に印をつける', goal: '等しい辺を、図で見えるようにする', desc: '同じ数の印（‖）がついた辺どうしが等しい' });
      S.forEach((s, i) => b.step([left(`#c{${s}=${mate[i]}}`)], { label: `印を ${i + 1}本`, desc: `$${s}$ と $${mate[i]}$ に、印を ${i + 1}本ずつつける`, fig: fig(i + 1, i) }));
      b.group({
        label: '頂点の相手を見つける',
        goal: 'A・B・C が、どの頂点と重なるか決める',
        desc: `**2つの辺の両方に出てくる文字** をさがす。${pairsTx(T)} が対応する`,
        quiz: choose(
          '頂点 $A$ に対応する頂点は、どれ？',
          `$${nb[0]}$`,
          ['D', 'E', 'F'].map((x): [string, string] => [`$${x}$`, x === 'D' ? 'アルファベットの順ではなく、等しい辺から決めよう。$A$ は $AB$ と $CA$ に入っている' : `$A$ は、$AB$ と $CA$ の両方に入っている。$${mate[0]}$ と $${mate[2]}$ の両方に入っている文字は？`]),
        ),
      });
      const V = ['A', 'B', 'C'];
      V.forEach((x, i) => {
        const [p, q] = at[i];
        const m = marks(3);
        const lit = (L: (SideMark | null)[]): (SideMark | null)[] => L.map((s, j) => (s && (j === p || j === q) ? { ...s, hot: true } : s));
        const sc = view(T, { n: 0, sa: lit(m[0]), sb: lit(m[1]) });
        const els: El[] = [
          ...shapeEls('p', { ...T.a, s: lit(m[0]), vp: V.map((_, j) => (j <= i ? PC[j] : undefined)) }),
          ...shapeEls('q', { ...T.b, s: lit(m[1]), vp: V.map((_, j) => (j <= i ? PC[j] : undefined)) }),
          dotp('hp', T.a.ps[i], { pen: PC[i], r: 5, hot: true }),
          dotp('hq', T.b.ps[i], { pen: PC[i], r: 5, hot: true }),
        ];
        b.step([left(`#${PC[i]}{${x}} …"${S[p]} と ${S[q]} の両方"`), left(`#${PC[i]}{${nb[i]}} …"${mate[p]} と ${mate[q]} の両方"`)], {
          label: `${x} の相手`,
          desc: `$${S[p]}=${mate[p]}$、$${S[q]}=${mate[q]}$。両方に出てくる文字どうし、$${x}$ と $${nb[i]}$ が対応する`,
          fig: { ...sc, els },
          ...(i === 0
            ? {
                why: {
                  title: 'なぜ、両方に出てくる文字を見るの？',
                  rule: '頂点は、**2つの辺が出会う所**。だから、2つの辺の名前の、どちらにも出てくる。',
                  blocks: [{ fig: { ...sc, els }, note: `印が ${p + 1}本の辺と ${q + 1}本の辺が出会う所は、左では $${x}$、右では $${nb[i]}$` }],
                  warn: '1つの辺だけ見ても決まらない。$AB=' + mate[0] + '$ だけでは、$A$ の相手が $' + mate[0][0] + '$ か $' + mate[0][1] + '$ か分からない。',
                },
              }
            : {}),
        });
      });
      const wrong = [`${mate[0]}${'DEF'.split('').find((c) => !mate[0].includes(c))}`, 'DEF', nb[1] + nb[0] + nb[2], nb[0] + nb[2] + nb[1]];
      b.add([left(congMx(T))], {
        label: '対応する順に書く',
        goal: '同じ順番に、頂点をならべる',
        desc: `$A$、$B$、$C$ の順に、相手の $${nb[0]}$、$${nb[1]}$、$${nb[2]}$ をならべる`,
        fig: view(T, { sa: marks(3)[0], sb: marks(3)[1] }),
        quiz: choose('合同を表す式は、どれ？', `$△ABC≡△${nb.join('')}$`, wrong.map((x): [string, string] => [`$△ABC≡△${x}$`, x === 'DEF' ? 'アルファベットの順ではなく、対応する順に書こう' : '左の1番目 $A$ の相手は、右の1番目に書く。順番をたしかめよう'])),
        why: {
          title: 'なぜ、対応する順に書くの？',
          rule: '順がそろっていると、**図を見なくても**、どの辺・どの角が等しいかを、式から読みとれる。',
          blocks: [{ lines: [left(congMx(T)), left(`#a{A}#b{B}=#a{${nb[0]}}#b{${nb[1]}}`)], note: '1番目と2番目の文字を見ると、等しい辺が分かる' }],
          warn: `順がばらばらだと、ちがう辺が等しいという意味になってしまう。`,
        },
      });
      overlay(b, T);
      return b.done({
        answer: `$△ABC≡△${nb.join('')}$`,
        check: `式から読むと、$AB=${nb[0]}${nb[1]}$、$BC=${nb[1]}${nb[2]}$、$CA=${nb[2]}${nb[0]}$。問題の3つの組と、合っている。`,
        doneGoal: '対応する順に書けた！',
      });
    },
  };
}

/* ---------------- same：方眼で、重ねて調べる ---------------- */

const SAME_TURN = [
  { v: 'quarter', t: '90° 回した向き' },
  { v: 'mirror', t: '裏返した向き' },
  { v: 'half', t: '180° 回した向き' },
  { v: 'same', t: 'アと同じ向き' },
];
const same: Part = {
  kind: {
    k: 'same',
    name: '重ねて調べる',
    group: G_SHAPE,
    sub: '方眼の上の、2つの三角形',
    form: '方眼の上に、直角三角形が2つある。\nア：よこ {0}・たて {1}\nイ：よこ {2}・たて {3}\nイは {a}\n2つは、合同？',
    f: [0, 1, 2, 3].map((i) => ({ name: ['アのよこ', 'アのたて', 'イのよこ', 'イのたて'][i], ops: '', size: 's' as const })),
    o: [{ name: 'イの向き', items: SAME_TURN }],
    ex: [vals('same', [5, 3, 5, 3], ['quarter']), vals('same', [6, 3, 4, 2], ['mirror']), vals('same', [6, 2, 4, 3], ['same'])],
    note: '目もりは 1〜8',
    preview: (v) => sameOf(v).fig({}),
  },
  read: (v) => sameJob(v),
};
interface SameData {
  a: [number, number];
  b: [number, number];
  /** それぞれの頂点：直角・よこの先・たての先 */
  A: P2[];
  B: P2[];
  h: number;
  u: number;
  /** B：イを動かした形。k：重ねる動きの進みぐあい（0〜1）、c：重ねおわったときの、名前の場所 */
  fig: (o: { a?: number; b?: number; B?: readonly P2[]; k?: number; c?: P2 }) => Scene;
  /** アを、よこ → たて → ななめ の順にかく */
  legs: (n: number) => Scene;
}
function sameOf(v: Vals): SameData {
  const n = [0, 1, 2, 3].map((i) => rInt(v.f[i], ['アのよこ', 'アのたて', 'イのよこ', 'イのたて'][i], { min: 1, max: 8 }));
  const how = rOpt(v, 0, SAME_TURN.map((x) => x.v));
  const turned = how === 'quarter';
  const wb = turned ? n[3] : n[2],
    hb = turned ? n[2] : n[3];
  const cols = n[0] + wb + 3,
    rows = Math.max(n[1], hb) + 2;
  const u = Math.min(FW / Math.max(cols, 12), 26, 200 / rows);
  const h = Math.round(rows * u);
  const x0 = Math.round((FW / u - cols) / 2) * u;
  const at = (x: number, y: number): P2 => [x0 + x * u, y * u];
  const A = [at(1, 1), at(1 + n[0], 1), at(1, 1 + n[1])];
  const X = 2 + n[0];
  const B =
    how === 'same'
      ? [at(X, 1), at(X + n[2], 1), at(X, 1 + n[3])]
      : how === 'mirror'
        ? [at(X + n[2], 1), at(X, 1), at(X + n[2], 1 + n[3])]
        : how === 'half'
          ? [at(X + n[2], 1 + n[3]), at(X, 1 + n[3]), at(X + n[2], 1)]
          : [at(X + n[3], 1), at(X + n[3], 1 + n[2]), at(X, 1)];
  const fig: SameData['fig'] = (o) => {
    const b2 = o.B ?? B;
    const small = area(b2) < area(A) ? b2 : A;
    const num = (id: string, p: P2, q: P2, r: P2, t: number): El => {
      const m: P2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
        L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const k: P2 = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L];
      const s = k[0] * (r[0] - m[0]) + k[1] * (r[1] - m[1]) > 0 ? -1 : 1;
      return txt(id, m, String(t), { dx: 12 * k[0] * s, dy: -12 * k[1] * s, pen: 'c', size: 14, box: true });
    };
    const els: El[] = [gridEl('grid', { x0: 0, y0: 0, x1: FW, y1: h }, u, u)];
    const t = (id: string, ps: readonly P2[], pen: Pen, nm: string, show: number, val: [number, number]): void => {
      els.push(...shapeEls(id, { ps, nm: [], bare: true, pen, fill: 0.2, g: [{ right: true, pen }, null, null], s: [show > 0 ? { pen: 'c', line: true, hot: show === 1 } : null, null, show > 1 ? { pen: 'c', line: true, hot: show === 2 } : null] }));
      /* 重ねたときは、2つの名前を左右にずらす。動いているあいだは、それぞれの三角形の中から、少しずつそこへ寄せる */
      const k = o.B ? (o.k ?? 1) : 0;
      els.push(txt(`${id}n`, lerpP(centroid(ps), o.c ?? centroid(small), k ** 3), nm, { pen, size: 15, bold: true, dx: (id === 'p' ? -10 : 10) * k }));
      if (show > 0) els.push(num(`${id}w`, ps[0], ps[1], ps[2], val[0]));
      if (show > 1) els.push(num(`${id}h`, ps[0], ps[2], ps[1], val[1]));
    };
    t('p', A, 'a', 'ア', o.a ?? 0, [n[0], n[1]]);
    t('q', b2, 'b', 'イ', o.b ?? 0, [n[2], n[3]]);
    return sheet(h, `方眼の上の直角三角形。アは直角をはさむ辺が ${n[0]} と ${n[1]}、イは ${n[2]} と ${n[3]}`, els);
  };
  const legs = (k: number): Scene =>
    sheet(h, `アの三角形を、${['', 'よこの辺', 'たての辺', 'ななめの辺'][k]}までかいたところ`, [
      gridEl('grid', { x0: 0, y0: 0, x1: FW, y1: h }, u, u),
      ...(k > 2 ? shapeEls('p', { ps: A, nm: [], bare: true, pen: 'a', fill: 0.2 }) : []),
      seg('w', A[0], A[1], { pen: 'c', w: 3.4 }),
      ...(k > 1 ? [ang('r', A[1], A[0], A[2], { pen: 'c', right: true, r: 11 }), seg('t', A[0], A[2], { pen: 'c', w: 3.4 })] : []),
      ...(k > 2 ? [seg('n', A[1], A[2], { pen: 'a', w: 3.4 })] : []),
    ]);
  return { a: [n[0], n[1]], b: [n[2], n[3]], A, B, h, u, fig, legs };
}
function sameJob(v: Vals): Job {
  const D = sameOf(v);
  const { a, b: c } = D;
  const ok = (a[0] === c[0] && a[1] === c[1]) || (a[0] === c[1] && a[1] === c[0]);
  const swap = a[0] !== c[0] && a[0] === c[1] && a[1] === c[0];
  const sameArea = a[0] * a[1] === c[0] * c[1],
    sameShape = a[0] * c[1] === a[1] * c[0] || a[0] * c[0] === a[1] * c[1];
  /* イを、アの直角に重ねたときの形。大きさのくらべやすい向き（長い辺どうし）にそろえる */
  const long = (x: [number, number]): boolean => x[0] >= x[1];
  const cross = ok ? swap : long(a) !== long(c);
  const goal: P2[] = (() => {
    const o = D.A[0];
    const w = cross ? c[1] : c[0],
      t = cross ? c[0] : c[1];
    const X: P2 = [o[0] + w * D.u, o[1]],
      Y: P2 = [o[0], o[1] + t * D.u];
    return cross ? [o, Y, X] : [o, X, Y];
  })();
  const go = carryTo(D.B, goal);
  const move = (t: number): P2[] => go(ease(t));
  const end = centroid(area(goal) < area(D.A) ? goal : D.A);
  /** イを重ねていくとちゅう（t：0〜1） */
  const onWay = (t: number): Scene => D.fig({ B: move(t), k: ease(t), c: end });
  return {
    text: `直角をはさむ辺が ${a[0]}と${a[1]}、${c[0]}と${c[1]} の直角三角形は合同？`,
    ask: { text: `方眼の上に、2つの直角三角形アとイがある。\n直角をはさむ辺の長さを目もりで数えて、合同かどうかを調べよう。` },
    start: 'アとイが、ぴったり重なるか調べる',
    solve() {
      const b = steps();
      b.start([say('ア と イ は、合同？')], { label: '図を見る', goal: 'アとイが、ぴったり重なるか調べる', desc: '合同とは、**ぴったり重なる** こと。形も大きさも同じ、という意味', fig: D.fig({}) });
      b.group({ label: '辺の長さを数える', goal: '直角をはさむ辺を、目もりで数える', desc: `直角をはさむ2つの辺は、アが $${a[0]}$ と $${a[1]}$、イが $${c[0]}$ と $${c[1]}$` });
      b.step([left(`#a{"ア"} … #c{${a[0]}} "と" #c{${a[1]}}`)], { label: 'アの辺', desc: `方眼の目もりを数える。アは、よこ $${a[0]}$、たて $${a[1]}$`, fig: D.fig({ a: 3 }) });
      b.step([left(`#a{"ア"} … #c{${a[0]}} "と" #c{${a[1]}}`), left(`#b{"イ"} … #c{${c[0]}} "と" #c{${c[1]}}`)], {
        label: 'イの辺',
        desc: `イの直角をはさむ辺は、$${c[0]}$ と $${c[1]}$`,
        fig: D.fig({ a: 3, b: 3 }),
        why: {
          title: 'なぜ、ななめの辺を数えなくていいの？',
          rule: '直角と、それをはさむ **2つの辺** が決まると、ななめの辺は **結ぶだけで決まる** から。',
          blocks: [{ play: [D.legs(1), D.legs(2), D.legs(3)], note: 'よこをひく → 直角にたてをひく → 両はしを結ぶ。ななめの辺は、1通りしかひけない' }],
          warn: 'ななめの辺は、目もりの線にそっていないので、目もりでは数えられない。',
        },
      });
      b.add([], {
        label: 'イを、アに重ねる',
        goal: '直角どうしを合わせて、重ねてみる',
        desc: ok ? 'イを動かして、直角の角どうしを合わせる。\n**ぴったり重なった**' : 'イを動かして、直角の角どうしを合わせる。\n**はみ出す所** や、足りない所がある',
        fig: D.fig({ a: ok ? 0 : 3, B: goal }),
        tween: (t) => onWay(Math.min(1, t / 0.95)),
        ms: 2200,
        quiz: choose('イを動かして重ねると、どうなる？', ok ? 'ぴったり重なる' : 'ぴったりは重ならない', [
          ok ? ['ぴったりは重ならない', '直角をはさむ2つの辺の長さを、くらべてみよう。向きは、変えてよいよ'] : ['ぴったり重なる', '直角をはさむ2つの辺の長さは、アとイで同じかな？'],
          ['向きがちがうから、重ならない', '合同を調べるときは、回しても裏返してもよいよ'],
          sameArea && !ok ? ['面積が同じだから、重なる', '面積が同じでも、形がちがうことがあるよ'] : ['どちらも直角三角形だから、重なる', '直角が同じでも、辺の長さがちがえば重ならないよ'],
        ]),
        why: ok
          ? {
              title: 'なぜ、動かしてもいいの？',
              rule: 'ずらす・回す・裏返すだけなら、**長さも角も変わらない**。だから、動かして重なれば合同といえる。',
              blocks: [{ play: [D.fig({}), onWay(0.5), D.fig({ B: goal })], note: 'のばしたり、ちぢめたりはしていない' }],
              warn: '「向きがちがうから合同でない」は、まちがい。',
            }
          : {
              title: sameArea ? '面積が同じなのに、合同じゃないの？' : sameShape ? '同じ形なのに、合同じゃないの？' : 'なぜ、合同ではないの？',
              rule: sameArea ? '合同は、**ぴったり重なる** こと。面積が同じでも、形がちがえば重ならない。' : sameShape ? '合同は、**大きさも同じ** こと。形が同じでも、大きさがちがえば重ならない。' : '合同は、**ぴったり重なる** こと。辺の長さがちがうと、どう動かしても重ならない。',
              blocks: [
                { play: [D.fig({}), D.fig({ a: 3, B: goal })], note: '重ねると、ずれている所が見える' },
                ...(sameArea ? [{ lines: [left(`"ア" … ${a[0]}×${a[1]}÷2=${(a[0] * a[1]) / 2}`), left(`"イ" … ${c[0]}×${c[1]}÷2=${(c[0] * c[1]) / 2}`)], note: '面積は同じ。でも、形がちがう' }] : []),
              ],
              warn: '合同といえるのは、形と大きさの **両方** が同じとき。',
            },
      });
      b.add([say(ok ? 'アとイは **合同**' : 'アとイは **合同ではない**')], {
        label: '合同か答える',
        goal: '重なったかどうかで決める',
        desc: ok ? '直角をはさむ2つの辺が、それぞれ等しい。ぴったり重なるので、合同' : `直角をはさむ辺は、アが $${a[0]}$ と $${a[1]}$、イが $${c[0]}$ と $${c[1]}$。\n長さがちがうので、重ならない`,
        quiz: choose('アとイは、合同？', ok ? '合同' : '合同ではない', [
          ok ? ['合同ではない', 'ぴったり重なったかどうかを、もう一度見よう'] : ['合同', 'ぴったり重なったかどうかを、もう一度見よう'],
          ['この図からは、分からない', '方眼があるので、辺の長さを数えられるよ'],
        ]),
      });
      return b.done({
        answer: ok ? 'アとイは、合同' : 'アとイは、合同ではない',
        check: ok
          ? `直角をはさむ2つの辺が、どちらも $${Math.max(...a)}$ と $${Math.min(...a)}$。間の角も、どちらも $90°$ で同じ。`
          : sameArea
            ? `面積はどちらも $${(a[0] * a[1]) / 2}$ だけれど、辺の長さがちがうので重ならない。`
            : sameShape
              ? `形は同じだけれど、イの辺はアの $${nMx(Q(Math.max(...c), Math.max(...a)))}$ 倍。大きさがちがうので重ならない。`
              : `長いほうの辺は $${Math.max(...a)}$ と $${Math.max(...c)}$、短いほうの辺は $${Math.min(...a)}$ と $${Math.min(...c)}$。両方が同じでないと、重ならない。`,
        doneGoal: '重ねて、たしかめられた！',
      });
    },
  };
}
export const SHAPE: Part[] = [corr, corra, quad, name, same];
