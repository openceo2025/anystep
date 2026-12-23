/* わけを説明する型。答えの数を出すのではなく、「なぜそういえるのか」を、理由をつけて1行ずつならべる。
 *   opp   対頂角は等しい
 *   inn   同じ側の内側の2つの角の和が 180° なら、平行
 *   sum   三角形の内角の和は 180°（頂点を通る平行線）
 *   ext   外角は、となり合わない2つの内角の和
 *   boom  へこんだ形の角（文字のまま、外角を2回）
 *   bis   ∠A＝∠B の三角形で、∠C の外角の二等分線は AB と平行（錯角が等しいことを示して、平行を説明する）
 * どの行も「理由 → 式」の組。答案に書く形と同じにしてある。 */
import { Q } from '../../core/rational.ts';
import { Board, angleScene, dirW, type AngSpec, type FigSpec, type LineSpec, type NameSpec } from '../../figure/anglefig.ts';
import { dirOf, dist, mid } from '../../figure/geom.ts';
import { quiz, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say, type Line } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { M, dg, type Sub } from './base.ts';
import { boomGeo, fillE, toE } from './boom.ts';
import { an, crossFig, paraFig, triFig } from './figs.ts';
import { dim, flat } from './hands.ts';
import { frames, whyAlt, whyCor, whyExt, whyLine, whyParallel } from './whys.ts';

const KS = ['opp', 'inn', 'sum', 'ext', 'boom', 'bis'] as const;
type PK = (typeof KS)[number];
interface Pv {
  k: PK;
}
const NAME: Record<PK, string> = {
  opp: '対頂角は等しい',
  inn: '内側の角の和が180°なら平行',
  sum: '三角形の内角の和は180°',
  ext: '外角は2つの内角の和',
  boom: 'へこんだ形の角',
  bis: '外角の二等分線が平行',
};
const ASK: Record<PK, string> = {
  opp: '2本の直線が交わっている。\n$∠a=∠c$ であることを、理由をつけて説明しよう。',
  inn: '2本の直線 $ℓ$、$m$ に、直線 $n$ が交わっている。\n$∠a+∠b=180°$ のとき、\n$ℓ//m$ であることを、\n理由をつけて説明しよう。',
  sum: 'どんな三角形でも $∠A+∠B+∠C=180°$ であることを、\n平行線を使って説明しよう。',
  ext: '三角形の外角 $∠ACD$ が、\n$∠A+∠B$ と等しいことを、\n平行線を使って説明しよう。',
  boom: 'へこんだ形で、\n$∠BDC=∠A+∠B+∠C$\nとなることを、\n理由をつけて説明しよう。',
  bis: '三角形 $ABC$ で、$∠A=∠B$。\n$CE$ は、外角 $∠ACD$ の二等分線。\n$AB//CE$ であることを、\n理由をつけて説明しよう。',
};
/** 理由と式の組 */
const by = (reason: string, ...es: Line[]): Line[] => [say(reason), ...es];
const A = '#a{∠A}',
  B = '#c{∠B}',
  C = '#d{∠C}';

/** 線のはじめと終わりを入れかえる（平行の印の向きを、もう1本の線とそろえるため） */
const up = (l: LineSpec): LineSpec => ({ ...l, a: l.b, b: l.a });
/** 問題の図 */
function pvFig(k: PK): FigSpec {
  switch (k) {
    case 'opp': {
      const f = crossFig([58, 122], 184);
      return { h: f.h, lines: f.lines, angs: [an('a', f.w(0), 'a', 'a'), an('c', f.w(2), 'c', 'e')], alt: '2本の直線が交わる図。右の角が ∠a、向かいの左の角が ∠c' };
    }
    case 'inn': {
      const f = paraFig(62, { h: 200, par: false });
      return { h: f.h, lines: f.lines, angs: [an('a', f.w(2), 'a', 'a'), an('b', f.w(7), 'b', 'b')], alt: '2直線 ℓ、m に直線 n が交わる図。内がわの、同じ側の角が ∠a と ∠b' };
    }
    case 'sum': {
      const t = triFig(56, 66, 58, { h: 204 });
      return { h: t.h, lines: t.sides, names: t.names, angs: [an('A', t.wA, '', 'a'), an('B', t.wB, '', 'c'), an('C', t.wC, '', 'd')], alt: '三角形 ABC。3つの内角に色がついている' };
    }
    case 'ext': {
      const t = triFig(62, 54, 64, { h: 200, ext: true });
      return { h: t.h, lines: [up(t.sides[0]), t.sides[1], t.sides[2], t.toD], names: [...t.names, { p: t.D, v: 'D' }], angs: [an('A', t.wA, '', 'a'), an('B', t.wB, '', 'c'), an('X', t.ext, '', 'e', { r: 30 })], alt: '三角形 ABC の辺 BC を D までのばした図。∠A、∠B と、外角 ∠ACD に色がついている' };
    }
    case 'boom': {
      const g = boomGeo(52, 32, 36);
      return { h: g.h, lines: g.lines, names: g.names, angs: [an('A', g.wA, '', 'a'), an('B', g.wB, '', 'c'), an('C', g.wC, '', 'd'), an('X', g.wD, '', 'e')], alt: 'へこんだ四角形 ABDC。∠A、∠B、∠C と、へこんだ所の ∠BDC に色がついている' };
    }
    default: {
      const t = triFig(56, 56, 68, { h: 200, ext: true });
      return {
        h: t.h,
        lines: [up(t.sides[0]), t.sides[1], t.sides[2], t.toD, { id: 'ce', a: t.C, b: t.E }],
        names: [...t.names, { p: t.D, v: 'D' }, { p: t.E, v: 'E' }],
        angs: [an('A', t.wA, '', 'a'), an('B', t.wB, '', 'a'), an('p', { o: t.C, a0: 56, a1: 112 }, '', 'b', { n: 2 }), an('q', { o: t.C, a0: 0, a1: 56 }, '', 'b', { n: 2 })],
        alt: '三角形 ABC で、∠A と ∠B に同じ色。外角 ∠ACD を、直線 CE が2等分している図',
      };
    }
  }
}

export const prove: Sub<Pv> = {
  kind: {
    k: 'prove',
    name: 'わけを説明する',
    group: '説明（証明）',
    sub: '理由をつけて、順にならべる',
    form: 'つぎのことを、理由をつけて説明しよう。\n{a}',
    f: [],
    o: [{ name: '説明すること', items: KS.map((k) => ({ v: k, t: NAME[k] })) }],
    ex: KS.map((k) => vals('prove', [], [k])),
    note: '数の答えではなく、「なぜそういえるのか」を書く',
  },
  read: (v) => ({ k: rOpt(v, 0, KS) }),
  fig: (p) => angleScene(pvFig(p.k)),
  text: (p) => `説明：${NAME[p.k]}`,
  ask: (p) => ({ text: ASK[p.k] }),
  start: () => 'なぜそういえるのかを、順に説明する',
  solve: (p) => SOLVE[p.k](),
  make: (t, lv) => vals('prove', [], [lv === 1 ? t.pick(['opp', 'inn']) : lv === 2 ? t.pick(['sum', 'ext']) : lv === 3 ? 'boom' : 'bis']),
};

/** 1つの図を、少しずつ変えながら進める */
function begin(k: PK, goal: string, line: string | string[], desc: string): { b: Builder; bd: Board; s0: FigSpec } {
  const b = steps(),
    bd = new Board(),
    s0 = pvFig(k);
  b.start((Array.isArray(line) ? line : [line]).map(say), { label: '説明すること', goal, desc, ...bd.show(s0) });
  return { b, bd, s0 };
}
/** 数で確かめることと、説明のちがい */
const whyAny = (v: string, eg: Line[]): Why =>
  why('数で確かめるだけでは、だめなの？', '数で確かめて分かるのは、**その図だけ**。文字や記号のまま説明すると、**どんな大きさのときも**いえる。', [{ lines: eg, note: `たとえばの数。これは「1つの例」で、説明ではない` }], v);
const quizAny = (ok: string, ng: [string, string][]): Quiz => quiz('この説明は、どんなときに成り立つ？', ok, ng);

const SOLVE: Record<PK, () => KitSolution> = {
  /* ---- 対頂角 ---- */
  opp() {
    const f = crossFig([58, 122], 184);
    const { b, bd, s0 } = begin('opp', '対頂角が等しいわけを、順に説明する', '$∠a$ と $∠c$ が等しいことを、説明する', '「等しそうに見える」では、説明にならない。どんな交わり方でもいえる理由をさがす');
    const [a, c] = s0.angs!,
      y = an('b', f.w(1), 'b', 'b'),
      [l1, l2] = f.lines;
    const fig = (angs: AngSpec[], lines: LineSpec[], alt: string): FigSpec => ({ ...s0, angs, lines, alt });
    b.add(by('一直線の角は $180°$ だから', eq('#a{∠a}+#b{∠b}', '180°', '=', { tag: '①' })), {
      label: '∠a と ∠b で一直線',
      goal: '∠a を、となりの ∠b とつなげる',
      desc: 'となりの角を $∠b$ とする。直線の片がわに、$∠a$ と $∠b$ がならんでいる',
      ...bd.show(fig([flat('z', f.O, f.w(0).a0, 56), a, y, dim(c, 0.3)], [{ ...l1, hot: true }, { ...l2, o: 0.5 }], '∠a と ∠b で一直線')),
      quiz: quiz('となりの角を $∠b$ とする。$∠a$ との関係と、理由は？', 'たすと $180°$。一直線だから', [
        ['等しい。対頂角だから', '「対頂角は等しい」は、いま説明している所。まだ使えないよ'],
        ['等しい。となりどうしだから', 'となりの角は、等しいとはかぎらないよ。図の大きさも、ちがうね'],
      ]),
      why: whyLine(),
    });
    b.add(by('同じように、一直線だから', eq('#e{∠c}+#b{∠b}', '180°', '=', { tag: '②' })), {
      label: '∠c と ∠b で一直線',
      goal: '∠c も、同じ ∠b とつなげる',
      desc: 'もう1本の直線で見ると、$∠b$ のとなりに $∠c$ がある',
      ...bd.show(fig([flat('z', f.O, f.w(1).a0, 56), dim(a, 0.3), y, c], [{ ...l1, o: 0.5 }, { ...l2, hot: true }], '∠c と ∠b で一直線')),
      quiz: quiz('つぎは、$∠c$ を、どの角とつなげるとよい？', '$∠b$（①にも出てくる角）', [
        ['$∠a$（向かいの角）', '$∠a$ と $∠c$ の関係は、これから説明する所。先に使うことはできないよ'],
        ['どの角ともつなげず、$180°$ とする', '$∠c$ だけでは $180°$ にならないよ。となりの角と合わせよう'],
      ]),
    });
    b.add(by('①、②から', eq('#a{∠a}', '180°-#b{∠b}'), eq('#e{∠c}', '180°-#b{∠b}')), {
      label: '2つの式をくらべる',
      goal: '∠a と ∠c を、同じ形で表す',
      desc: 'どちらの式も、$∠b$ を右辺へ移項した形。右辺が**まったく同じ**',
      ...bd.show(fig([a, y, c], f.lines, '∠a、∠b、∠c の3つに注目した図')),
      quiz: quiz('①と②をくらべると、何がいえる？', '$∠a$ も $∠c$ も、$180°$ から同じ $∠b$ をひいた大きさ', [
        ['$∠a$ と $∠b$ が等しい', '①から分かるのは、**和**が $180°$ ということ。等しいかどうかは分からないよ'],
        ['$∠a$ と $∠c$ をたすと $180°$', '$∠a$ と $∠c$ をたす式は、どこにもないよ。①と②の両方に出てくるのは、どの角かな'],
      ]),
    });
    b.add(by('したがって', eq('#a{∠a}', '#e{∠c}')), {
      label: '等しいといえる',
      goal: '説明をしめくくる',
      desc: '同じ $180°$ から、同じ $∠b$ をひいた残り。だから、等しい',
      ...bd.move(fig([a, dim(y, 0.4), { ...c, span: true, r: 44 }, { ...a, id: 'a2', w: f.w(2) }], f.lines, '∠a を半回転させると、∠c にぴったり重なる図'), [{ id: 'a2', from: 'a', via: 'turn', spin: 180 }]),
      quiz: quizAny('2直線が、どんな角度で交わっていても', [
        ['この図の角度のときだけ', '$∠b$ の大きさを、1つも決めずに説明したよ。図の角度は使っていないね'],
        ['$∠b$ が $90°$ のときだけ', '$90°$ という数は、説明のどこにも出てこないよ'],
      ]),
      why: whyAny('テストで「説明しなさい」と言われたら、数ではなく、理由を書く。', [eq('∠b', '122°'), eq('∠a', '180°-122°=58°'), eq('∠c', '180°-122°=58°')]),
    });
    return b.done({ answer: M('∠a=∠c'), check: `たとえば $∠b=122°$ なら、$∠a$ も $∠c$ も $58°$。説明と合っている`, doneGoal: '理由をつけて説明できた' });
  },

  /* ---- 同じ側の内側の角 → 平行 ---- */
  inn() {
    const f = paraFig(62, { h: 200, par: false });
    const { b, bd, s0 } = begin('inn', '平行といえるわけを、順に説明する', ['$∠a+∠b=180°$ のとき、', '$ℓ//m$ であることを、説明する'], '平行かどうかは、まだ分からない。**平行線になるための条件**（同位角か錯角が等しい）へもっていく');
    const [a, y] = s0.angs!,
      c = an('c', f.w(4), 'c', 'c'),
      [l, m, n] = f.lines;
    const fig = (angs: AngSpec[], lines: LineSpec[], alt: string): FigSpec => ({ ...s0, angs, lines, alt });
    b.add(by('直線 $m$ は、一直線だから', eq('#c{∠c}+#b{∠b}', '180°', '=', { tag: '①' })), {
      label: '∠b のとなりを見る',
      goal: '∠a と錯角になる角を、式に入れる',
      desc: '$∠b$ のとなりを $∠c$ とする。$∠a$ と $∠c$ は、**錯角の位置**にある',
      ...bd.show(fig([flat('z', f.Q, 0, 54), dim(a, 0.4), y, c], [{ ...l, o: 0.5 }, { ...m, hot: true }, n], '∠c と ∠b で一直線')),
      quiz: quiz('$∠a$ と錯角の位置にあるのは、どの角？', '$∠b$ のとなりの、左の角', [
        ['$∠b$', '$∠a$ と $∠b$ は、直線 $n$ の**同じ側**にあるよ。錯角は、反対がわの角だね'],
        ['$∠a$ の真上の角', '錯角は、2直線の**内がわ**にある角だよ。$ℓ$ より上は、外がわだね'],
      ]),
      why: whyLine(),
    });
    b.group({
      label: '∠a と ∠c をくらべる',
      goal: '錯角が等しいことを示す',
      desc: '分かっている式と①を、見くらべる',
      quiz: quiz('①と、$∠a+∠b=180°$ から、何がいえる？', '$∠a$ と $∠c$ は等しい', [
        ['$∠a$ と $∠b$ は等しい', '分かっているのは、**和**が $180°$ ということだけだよ'],
        ['$∠b$ と $∠c$ は等しい', '①は、**和**が $180°$ という式だよ。2つの式の両方に出てくる角に注目しよう'],
      ]),
    });
    b.step(by('はじめから分かっていること', eq('#a{∠a}+#b{∠b}', '180°', '=', { tag: '②' })), { label: '分かっていることを書く', desc: '問題に書いてあることは、そのまま使ってよい', ...bd.show(fig([a, y, dim(c, 0.4)], [l, m, n], '∠a と ∠b に注目した図')) });
    b.step(by('①、②から', eq('#a{∠a}', '#c{∠c}')), {
      label: '2つの式をくらべる',
      desc: 'どちらも、$180°$ から同じ $∠b$ をひいた大きさ。だから、等しい',
      ...bd.show(fig([a, dim(y, 0.4), c], [l, m, n], '∠a と ∠c が等しい')),
      why: why('①と②から、なぜ等しいといえる？', '$180°$ から、同じ $∠b$ をひいているから。ひく数が同じなら、残りも同じになる。', [{ lines: [eq('#c{∠c}', '180°-#b{∠b}'), eq('#a{∠a}', '180°-#b{∠b}')] }]),
    });
    b.add(by('錯角が等しいから', ctr('ℓ//m')), {
      label: '平行だといえる',
      goal: '平行線になるための条件を使う',
      desc: '$∠a$ と $∠c$ は錯角。**錯角が等しいとき、2直線は平行**',
      ...bd.move(fig([a, dim(y, 0.3), { ...c, span: true, r: 42 }, { ...a, id: 'a2', w: f.w(4) }], [{ ...l, par: 1, parAt: 0.86 }, { ...m, par: 1, parAt: 0.86 }, n], '∠a をずらして半回転させると、∠c に重なる。ℓ と m は平行'), [{ id: 'a2', from: 'a', via: 'slide-turn', spin: 180 }]),
      quiz: quiz('$ℓ$ と $m$ が平行だといえる理由は？', '錯角が等しいから', [
        ['平行だから、錯角が等しい', 'それは、平行だと**分かっているとき**に使うきまり。いまは、平行かどうかを調べているよ'],
        ['対頂角が等しいから', '対頂角は、平行でなくても、いつも等しいよ。平行の理由にはならないね'],
        ['平行に見えるから', '見た目では、説明にならないよ。角の関係で理由を書こう'],
      ]),
      why: whyParallel(62, Q(62)),
    });
    return b.done({ answer: M('ℓ//m'), check: 'たとえば $∠a=118°$、$∠b=62°$ なら、$∠c=180°-62°=118°$。$∠a$ と等しくなる', doneGoal: '理由をつけて説明できた' });
  },

  /* ---- 内角の和 ---- */
  sum() {
    const t = triFig(56, 66, 58, { h: 204 });
    const { b, bd, s0 } = begin('sum', '内角の和が 180° のわけを、順に説明する', '$∠A+∠B+∠C=180°$ であることを、説明する', '3つの角は、はなれた場所にある。**1か所に集める**方法を考える');
    const [wa, wb, wc] = s0.angs!;
    const D: [number, number] = [t.A[0] - 116, t.A[1]],
      E: [number, number] = [t.A[0] + 116, t.A[1]];
    const de: LineSpec = { id: 'de', a: D, b: E, help: true, par: 1, parAt: 0.9 },
      sides: LineSpec[] = [t.sides[0], { ...t.sides[1], par: 1, parAt: 0.9 }, t.sides[2]];
    const names: NameSpec[] = [{ p: t.A, v: 'A', from: [t.A[0], t.A[1] - 20] }, ...t.names.slice(1), { p: D, v: 'D' }, { p: E, v: 'E' }];
    const fig = (angs: AngSpec[], alt: string): FigSpec => ({ ...s0, lines: [...sides, de], names, angs, alt });
    const b2 = { ...wb, id: 'b2', w: dirW(t.A, 180, dirOf(t.A, t.B)) },
      c2 = { ...wc, id: 'c2', w: dirW(t.A, dirOf(t.A, t.C), 360) };
    b.add(say('$A$ を通って、$BC$ に平行な直線 $DE$ をひく'), {
      label: '補助線をひく',
      goal: '角をうつせる、平行線を作る',
      desc: '平行線があれば、**錯角**で角をうつせる',
      ...bd.show(fig([wa, wb, wc], 'A を通って、BC に平行な直線 DE をひいた図')),
      quiz: quiz('3つの角を1か所に集めたい。どんな線をひく？', '頂点 $A$ を通って、$BC$ に平行な直線', [
        ['頂点 $A$ から、$BC$ に垂直な線', '直角はできるけれど、$∠B$ と $∠C$ を1か所に集められないよ'],
        ['頂点 $A$ と、$BC$ のまん中をむすぶ線', '三角形は2つに分かれるけれど、角をうつせる平行線がないよ'],
      ]),
      why: why('補助線は、どうやって思いつくの？', '目当ては「3つの角を集めて、**一直線**（$180°$）にする」こと。角をうつすには、**平行線**がいる。', [
        {
          play: frames(
            { ...s0, angs: [wa, wb, wc], alt: '三角形の3つの角' },
            fig([wa, wb, wc], 'A を通る平行線をひいた図'),
            fig([wa, dim(wb, 0.3), dim(wc, 0.3), b2, c2, flat('z', t.A, 180, 56)], '3つの角が A に集まって一直線になった図'),
          ),
          note: '一直線ができれば、「たすと $180°$」がいえる',
        },
      ]),
    });
    b.group({
      label: '錯角で、角をうつす',
      goal: '∠B と ∠C を、頂点 A に集める',
      desc: '$DE//BC$ だから、錯角は等しい',
      quiz: quiz('$∠B$ と $∠DAB$ が等しいといえる理由は？', '平行線の錯角だから', [
        ['対頂角だから', '対頂角は、1つの点で向かいあう角。$∠B$ と $∠DAB$ は、頂点がちがうよ'],
        ['平行線の同位角だから', '$AB$ をはさんで、**反対がわ**にあるよ。この位置の名前は何かな'],
        ['はかったら、同じだったから', 'はかって分かるのは、その図だけ。どんな三角形でもいえる理由をつけよう'],
      ]),
    });
    const spin = (v: number): number => v;
    b.step(by('$DE//BC$ で、錯角は等しいから', eq(B, '#c{∠DAB}', '=', { tag: '①' })), {
      label: '∠B をうつす',
      desc: '$AB$ をはさんで反対がわ。平行線の**錯角**だから、等しい',
      ...bd.move(fig([dim(wa, 0.4), wb, dim(wc, 0.4), b2], '∠B を、錯角として A にうつした図'), [{ id: 'b2', from: 'B', about: mid(t.A, t.B), spin: spin(180) }], 1900),
      why: whyAlt(66, '●', 1, '○'),
    });
    b.step(by('同じように、錯角は等しいから', eq(C, '#d{∠EAC}', '=', { tag: '②' })), {
      label: '∠C をうつす',
      desc: '$AC$ をはさんで反対がわ。こちらも**錯角**',
      ...bd.move(fig([dim(wa, 0.4), dim(wb, 0.4), wc, b2, c2], '∠C も、錯角として A にうつした図'), [{ id: 'c2', from: 'C', about: mid(t.A, t.C), spin: spin(-180) }], 1900),
    });
    b.group({
      label: '一直線を使う',
      goal: 'A に集まった3つの角を、式にする',
      desc: '$D$、$A$、$E$ は一直線。3つの角をたすと $180°$',
      quiz: quiz('$A$ に集まった3つの角の関係は？ その理由は？', 'たすと $180°$。一直線だから', [
        ['たすと $180°$。三角形の内角だから', '「内角の和は $180°$」は、いま説明している所。まだ使えないよ'],
        ['たすと $360°$。1まわりだから', '$DE$ の下がわだけだから、1まわりの半分だよ'],
      ]),
    });
    b.step(by('$D$、$A$、$E$ は、一直線にあるから', eq(`#c{∠DAB}+${A}+#d{∠EAC}`, '180°')), {
      label: '3つの角をたす',
      desc: '$A$ のまわりで、直線 $DE$ の片がわに、3つの角がならんでいる',
      ...bd.show(fig([flat('z', t.A, 180, 58), wa, dim(wb, 0.3), dim(wc, 0.3), b2, c2], 'A に集まった3つの角で一直線')),
      why: whyLine(),
    });
    b.step(by('①、②から', eq(`${B}+${A}+${C}`, '180°')), {
      label: 'もとの角にもどす',
      desc: '$∠DAB$ を $∠B$ に、$∠EAC$ を $∠C$ におきかえると、説明したかった式になる',
      ...bd.show(fig([wa, wb, wc, dim(b2, 0.5), dim(c2, 0.5)], '3つの内角の和が 180°')),
      why: whyAny('「はかったら $180°$ だった」「切ってならべたら一直線になった」も、確かめただけ。', [eq('56°+66°+58°', '180°'), eq('30°+40°+110°', '180°')]),
    });
    return b.done({ answer: M('∠A+∠B+∠C=180°'), check: '図の三角形の角は $56°$、$66°$、$58°$。たすと $180°$ で、説明と合っている', doneGoal: '理由をつけて説明できた' });
  },

  /* ---- 外角 ---- */
  ext() {
    const t = triFig(62, 54, 64, { h: 200, ext: true });
    const { b, bd, s0 } = begin('ext', '外角が2つの内角の和になるわけを説明する', '$∠ACD=∠A+∠B$ であることを、説明する', '$∠A$ と $∠B$ を、外角 $∠ACD$ の中に入れる方法を考える');
    const [wa, wb, wx] = s0.angs!;
    const X = '#e{∠ACD}';
    const sides: LineSpec[] = [{ ...up(t.sides[0]), par: 1, parAt: 0.5 }, t.sides[1], t.sides[2]];
    const names: NameSpec[] = [...(s0.names ?? []), { p: t.E, v: 'E' }];
    const fig = (angs: AngSpec[], alt: string): FigSpec => ({ ...s0, lines: [...sides, t.toD, { ...t.toE, par: 1, parAt: 0.62 }], names, angs, alt });
    const a2 = { ...wa, id: 'a2', w: t.A2 },
      b2 = { ...wb, id: 'b2', w: t.B2 },
      whole = { ...wx, span: true, r: 62 };
    b.add(say('$C$ を通って、$BA$ に平行な直線 $CE$ をひく'), {
      label: '補助線をひく',
      goal: '角をうつせる、平行線を作る',
      desc: '平行線があれば、**錯角**と**同位角**で角をうつせる',
      ...bd.show(fig([wa, wb, dim(wx, 0.5)], 'C を通って、BA に平行な直線 CE をひいた図')),
      quiz: quiz('$∠A$ と $∠B$ を $C$ に集めたい。どんな線をひく？', '頂点 $C$ を通って、$BA$ に平行な直線', [
        ['頂点 $C$ から、$BA$ に垂直な線', '直角はできるけれど、$∠A$ や $∠B$ を $C$ にうつせないよ'],
        ['$∠ACD$ を2等分する線', '$∠A$ と $∠B$ が同じ大きさとは、かぎらないよ。角をうつせる線を考えよう'],
      ]),
      why: why('補助線は、どうやって思いつくの？', '$∠A$ と $∠B$ を、$C$ の所へ**うつしたい**。角の大きさを変えずにうつせるのは、**平行線**があるとき。', [
        { play: frames({ ...s0, alt: '三角形と外角' }, fig([wa, wb, dim(wx, 0.4)], 'C を通る平行線をひいた図'), fig([dim(wa, 0.3), dim(wb, 0.3), a2, b2], '∠A と ∠B が C に集まった図')), note: '外角の中に、2つの角がすきまなく入る' },
      ]),
    });
    b.group({
      label: '角を C にうつす',
      goal: '∠A と ∠B を、外角の中に入れる',
      desc: '$BA//CE$ だから、錯角も同位角も等しい',
      quiz: quiz('$∠A$ と $∠ACE$ が等しいといえる理由は？', '平行線の錯角だから', [
        ['平行線の同位角だから', '$AC$ をはさんで、**反対がわ**にあるよ。この位置の名前は何かな'],
        ['対頂角だから', '対頂角は、1つの点で向かいあう角。$∠A$ と $∠ACE$ は、頂点がちがうよ'],
        ['二等分線だから', '$CE$ は、$BA$ に平行にひいた線。角を2等分する線ではないよ'],
      ]),
    });
    b.step(by('$BA//CE$ で、錯角は等しいから', eq(A, '#a{∠ACE}', '=', { tag: '①' })), {
      label: '∠A をうつす',
      desc: '$AC$ をはさんで反対がわ。平行線の**錯角**だから、等しい',
      ...bd.move(fig([wa, dim(wb, 0.4), a2], '∠A を、錯角として C にうつした図'), [{ id: 'a2', from: 'A', via: 'both', spin: -180 }], 1900),
      why: whyAlt(62, '●', 1, '○'),
    });
    b.step(by('$BA//CE$ で、同位角は等しいから', eq(B, '#c{∠ECD}', '=', { tag: '②' })), {
      label: '∠B をうつす',
      desc: '$BD$ にそってずらすと、ぴったり重なる。平行線の**同位角**だから、等しい',
      ...bd.move(fig([dim(wa, 0.4), wb, a2, b2], '∠B を、同位角として C にうつした図'), [{ id: 'b2', from: 'B', via: 'slide' }]),
      why: whyCor(54, '●', 3, '○'),
    });
    b.group({
      label: '外角の式を作る',
      goal: '2つの角を合わせて、外角にする',
      desc: '$∠ACD$ は、$∠ACE$ と $∠ECD$ を合わせた角',
      quiz: quiz('$∠ACD$ は、どの角を合わせたもの？', '$∠ACE$ と $∠ECD$', [
        ['$∠ACB$ と $∠ACE$', '$∠ACB$ は、三角形の**中**の角。外角 $∠ACD$ には入らないよ'],
        ['$∠A$ と $∠ACB$', '$∠ACD$ は、直線 $AC$ と $CD$ の間の角。その中にある2つの角を見よう'],
      ]),
    });
    b.step(by('$∠ACD$ は、この2つを合わせた角だから', eq(X, '#a{∠ACE}+#c{∠ECD}')), { label: '2つに分けて書く', desc: '直線 $CE$ が、$∠ACD$ を2つに分けている', ...bd.show(fig([whole, dim(wa, 0.3), dim(wb, 0.3), a2, b2], '∠ACD は、∠ACE と ∠ECD を合わせた角')) });
    b.step(by('①、②から', eq(X, `${A}+${B}`)), {
      label: 'もとの角にもどす',
      desc: '$∠ACE$ を $∠A$ に、$∠ECD$ を $∠B$ におきかえると、説明したかった式になる',
      ...bd.show(fig([whole, wa, wb, dim(a2, 0.6), dim(b2, 0.6)], '外角は、∠A と ∠B の和')),
      why: whyAny('このきまりを1度説明したら、あとの問題では「外角だから」と書いて使ってよい。', [eq('∠A+∠B', '62°+54°=116°'), eq('∠ACD', '180°-64°=116°')]),
    });
    return b.done({ answer: M('∠ACD=∠A+∠B'), check: '図の三角形では、$∠A=62°$、$∠B=54°$、$∠ACD=116°$。$62°+54°=116°$ で合っている', doneGoal: '理由をつけて説明できた' });
  },

  /* ---- へこんだ形 ---- */
  boom() {
    const g = boomGeo(52, 32, 36);
    const { b, bd, s0 } = begin('boom', 'へこんだ形の角のきまりを、順に説明する', '$∠BDC=∠A+∠B+∠C$ であることを、説明する', 'このままでは三角形がない。**三角形ができる補助線**を考える');
    const [wa, wb, wc, wx] = s0.angs!;
    const X = '#e{∠BDC}',
      Y = '#b{∠BEC}';
    const names: NameSpec[] = [...g.names, { p: g.E, v: 'E' }];
    const fig = (angs: AngSpec[], alt: string, w?: 'abe' | 'cde'): FigSpec => ({ ...s0, lines: [...g.lines, toE(g)], names, angs, alt, ...(w ? { back: fillE(g, w) } : {}) });
    const e = an('e', g.wE, '', 'b'),
      big = { ...wx, span: true, r: Math.min(58, 0.9 * Math.min(dist(g.D, g.B), dist(g.D, g.C))) };
    const a2 = { ...wa, id: 'a2', w: g.aE, r: 24 },
      b2 = { ...wb, id: 'b2', w: g.bE, r: 24 },
      e2 = { ...e, id: 'e2', w: g.eD, r: 24 },
      c2 = { ...wc, id: 'c2', w: g.cD, r: 24 };
    b.add([say('$BD$ を $D$ の先へのばして、$AC$ との交点を $E$ とする')], {
      label: '補助線をひく',
      goal: '外角が使える三角形を作る',
      desc: '三角形が2つできる。大きい $ABE$ と、小さい $CDE$',
      ...bd.show(fig([wa, wb, wc, wx], 'BD をのばして、AC と E で交わらせた図')),
      quiz: quiz('どんな線をひくと、三角形ができる？', '$BD$ をのばして、$AC$ と交わらせる', [
        ['$A$ から、下へまっすぐな線をひく', '下へまっすぐな線は、$D$ を通るとはかぎらない。$D$ の角と、つながらないよ'],
        ['$∠A$ を2等分する線をひく', 'その線は、$D$ を通るとはかぎらない。いまある辺をのばしてみよう'],
      ]),
      why: why('なぜ、辺をのばすの？', '$∠BDC$ を、**三角形の外角**にしたいから。外角なら、2つの内角の和で表せる。', [
        { play: frames({ ...s0, angs: [wx], alt: 'へこんだ形' }, { ...fig([wx], 'BD をのばすと、∠BDC は三角形 CDE の外角になる', 'cde') }), note: '$BD$ をのばすと、$∠BDC$ は三角形 $CDE$ の外角になる' },
      ]),
    });
    b.add(by('三角形 $ABE$ の外角だから', eq(Y, `${A}+${B}`, '=', { tag: '①' })), {
      label: '大きい三角形の外角',
      goal: '∠A と ∠B を、E に集める',
      desc: '三角形 $ABE$ で、$∠BEC$ は外角。$∠A$ と $∠B$ の和',
      ...bd.move(fig([wa, wb, dim(wc, 0.3), dim(wx, 0.3), { ...e, span: true, r: 38 }, a2, b2], '三角形 ABE の外角 ∠BEC の中に、∠A と ∠B が入った図', 'abe'), [{ id: 'a2', from: 'A', via: 'slide' }, { id: 'b2', from: 'B', via: 'both', spin: 180 }], 2000),
      quiz: quiz('$∠BEC=∠A+∠B$ といえる理由は？', '三角形 $ABE$ の外角だから', [
        ['三角形 $CDE$ の外角だから', '$∠A$ と $∠B$ を内角にもつのは、どの三角形かな'],
        ['三角形の内角の和だから', '内角の和なら、$∠AEB$ も入れて $180°$ という式になるよ'],
      ]),
      why: whyExt(Q(52), Q(32), { v: ['●', '▲'] }),
    });
    b.add(by('三角形 $CDE$ の外角だから', eq(X, `${Y}+${C}`, '=', { tag: '②' })), {
      label: '小さい三角形の外角',
      goal: '∠BDC を、∠BEC と ∠C で表す',
      desc: '三角形 $CDE$ で、$∠BDC$ は外角。$∠BEC$（$∠DEC$）と $∠C$ の和',
      ...bd.move(fig([dim(wa, 0.3), dim(wb, 0.3), wc, big, e, e2, c2], '三角形 CDE の外角 ∠BDC の中に、∠BEC と ∠C が入った図', 'cde'), [{ id: 'e2', from: 'e', via: 'slide' }, { id: 'c2', from: 'C', via: 'both', spin: -180 }], 2000),
      quiz: quiz('$∠BDC$ は、どの三角形の外角？', '三角形 $CDE$', [
        ['三角形 $ABE$', '$∠BDC$ の頂点は $D$。三角形 $ABE$ の頂点に、$D$ はないよ'],
        ['三角形 $ABC$', '三角形 $ABC$ の角ではないよ。$D$ を頂点にもつ三角形をさがそう'],
      ]),
      why: why('∠DEC と ∠BEC は、同じ角？', '$B$、$D$、$E$ は一直線にならんでいる。だから、$∠DEC$ と $∠BEC$ は**同じ角**を、ちがう点で表したもの。', [{ fig: angleScene(fig([an('e', g.wE, '', 'b', { r: 34 })], '∠DEC と ∠BEC は同じ角', 'cde')), note: '$E$ から見て、$D$ も $B$ も同じ方向にある' }]),
    });
    b.add(by('①を、②に入れると', eq(X, `${A}+${B}+${C}`)), {
      label: '2つの式を1つにする',
      goal: '∠BEC を消して、∠A・∠B・∠C だけにする',
      desc: '②の $∠BEC$ を、①の $∠A+∠B$ におきかえる',
      ...bd.show(fig([wa, wb, wc, big, { ...wa, id: 'a3', w: { o: g.D, a0: g.eD.a0, a1: g.eD.a0 + 52 }, r: 24 }, { ...wb, id: 'b3', w: { o: g.D, a0: g.eD.a0 + 52, a1: g.eD.a1 }, r: 24 }, c2].map((q) => q as AngSpec), '∠BDC の中に、∠A、∠B、∠C の3つがならんだ図')),
      quiz: quiz('②の $∠BEC$ を、何におきかえる？', '①の $∠A+∠B$', [
        ['$180°-∠C$', '$∠C$ と $∠BEC$ をたしても、$180°$ にはならないよ（$∠CDE$ がある）。①の式を見よう'],
        ['$∠AEB$', '$∠AEB$ は、$∠BEC$ の**となり**の角。等しくはないよ'],
      ]),
      why: whyAny('①②と番号をつけておくと、どの式を使ったかが、読む人に伝わる。', [eq('∠A+∠B+∠C', '52°+32°+36°=120°'), eq('∠BDC', '120°')]),
    });
    return b.done({ answer: '$∠BDC$ は、$∠A+∠B+∠C$ と等しい', check: `図の角は $52°$、$32°$、$36°$。たすと $120°$ で、図の $∠BDC$ と合っている`, doneGoal: '理由をつけて説明できた' });
  },

  /* ---- 外角の二等分線 ---- */
  bis() {
    const t = triFig(56, 56, 68, { h: 200, ext: true });
    const { b, bd, s0 } = begin('bis', '平行といえるわけを、順に説明する', ['$∠A=∠B$、$CE$ は $∠ACD$ の二等分線。', '$AB//CE$ であることを、説明する'], '平行を説明するには、**同位角か錯角が等しい**ことを見つければよい');
    const [wa, wb, p, q] = s0.angs!;
    const X = '#e{∠ACD}',
      P = '#b{∠ACE}';
    const fig = (angs: AngSpec[], alt: string, par = false): FigSpec => ({ ...s0, lines: par ? s0.lines.map((l) => (l.id === 'ab' || l.id === 'ce' ? { ...l, par: 1, parAt: 0.6 } : l)) : s0.lines, angs, alt });
    const whole = an('x', t.ext, '', 'e', { span: true, r: 62 });
    const a2 = { ...wa, id: 'a2', w: t.A2, r: 24 },
      b2 = { ...wb, id: 'b2', w: t.B2, r: 24 };
    b.add(by('三角形 $ABC$ の外角だから', eq(X, `${A}+#a{∠B}`, '=', { tag: '①' })), {
      label: '外角のきまりを使う',
      goal: '∠ACD を、∠A と ∠B で表す',
      desc: '外角は、となり合わない2つの内角の和',
      ...bd.move(fig([wa, wb, whole, a2, b2], '外角 ∠ACD の中に、∠A と ∠B が入った図'), [{ id: 'a2', from: 'A', via: 'both', spin: -180, at: [0, 0.6] }, { id: 'b2', from: 'B', via: 'slide', at: [0.4, 1] }], 2400),
      quiz: quiz('$∠ACD$ を、$∠A$ と $∠B$ で表すと？', '$∠A+∠B$', [
        ['$180°-∠A$', '$180°$ からひくなら、$∠ACB$ だよ。外角のきまりを使ってみよう'],
        ['$∠A$ と等しい', '外角は、1つの内角より大きい。となり合わない2つの内角を合わせた大きさだよ'],
      ]),
      why: whyExt(Q(56), Q(56), { v: ['●', '●'] }),
    });
    b.group({
      label: '∠ACE を ∠A で表す',
      goal: '錯角の位置にある2つの角を、くらべられるようにする',
      desc: '$∠A=∠B$ と、二等分線を使う',
      quiz: quiz('①と $∠A=∠B$ から、$∠ACD$ の大きさは？', '$∠A$ の2つ分', [
        ['$∠A$ の1つ分', '①の右辺には、$∠A$ と $∠B$ がある。どちらも同じ大きさだね'],
        ['$∠A$ の半分', '$∠ACD$ は、$∠A$ より大きい角だよ'],
      ]),
    });
    b.step(by('$∠A=∠B$ だから、①は', eq(X, `2${A}`.replace('2#a{∠A}', '#a{2∠A}'))), {
      label: '∠B を ∠A におきかえる',
      desc: '$∠A+∠A$ で、$∠A$ の2つ分',
      why: why('∠B を ∠A に書きかえてもいいの？', '$∠A=∠B$ は、問題で**はじめから分かっていること**。等しいものは、おきかえてよい。', [{ lines: [eq(X, `${A}+#a{∠B}`), eq(X, `${A}+${A}`), eq(X, '#a{2∠A}')] }]),
    });
    b.step(by('$CE$ は $∠ACD$ の二等分線だから', eq(P, `${X}÷2=${A}`)), { label: '半分にする', desc: '$∠ACE$ は $∠ACD$ の半分。$2∠A$ の半分だから、$∠A$', ...bd.show(fig([wa, dim(wb, 0.4), { ...p, r: 30 }, dim(q, 0.4)], '∠ACE と ∠A が等しい')) });
    b.add(by('錯角が等しいから', ctr('AB//CE')), {
      label: '平行だといえる',
      goal: '平行線になるための条件を使う',
      desc: '$∠A$ と $∠ACE$ は、$AC$ をはさんだ**錯角**。等しいから、平行',
      ...bd.move(fig([wa, dim(wb, 0.3), dim(q, 0.3), { ...p, r: 46, span: true }, a2], '∠A が、錯角の ∠ACE に重なる。AB と CE は平行', true), [{ id: 'a2', from: 'A', via: 'both', spin: -180 }], 1900),
      quiz: quiz('$∠A=∠ACE$ から、$AB//CE$ といえる理由は？', '錯角が等しいから', [
        ['同位角が等しいから', '$∠A$ と $∠ACE$ は、$AC$ をはさんで**反対がわ**にあるよ'],
        ['$AB//CE$ で、錯角は等しいから', '$AB//CE$ は、これからいいたいこと。それを理由に使うことはできないよ'],
        ['対頂角が等しいから', '対頂角は、1つの点で向かいあう角。$∠A$ と $∠ACE$ は、頂点がちがうよ'],
      ]),
      why: whyParallel(56, Q(56)),
    });
    return b.done({ answer: M('AB//CE'), check: `図の三角形では、$∠A=56°$、$∠ACD=${dg(112)}$。半分の $∠ACE$ も $56°$ で、錯角が等しい`, doneGoal: '理由をつけて説明できた' });
  },
};
