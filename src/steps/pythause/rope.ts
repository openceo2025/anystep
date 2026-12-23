/* 最短の道：立体の表面を通る糸。側面や面を開いて、直線にして求める。 */
import { choose, steps, why } from '../../kit/build.ts';
import { whyPlus } from '../../kit/pythag.ts';
import type { Why } from '../../kit/theme.ts';
import { nodesStr } from '../../kit/vals.ts';
import { askTri, chooseVal, cm, ctr, decOf, eq, fin, fits, hypOf, lenOf, M, N, nMx, piS, powMx, puller, Q, rLen, ratOf, say, sqOf, T, take, UserError, vals, type Builder, type Job, type Len, type Part1 } from './base.ts';
import { boxFig } from './diag.ts';
import { Fig, type Look, type Scene } from './fig.ts';
import { boxNet, coneNet, opening, tetraNet, tubeNet, type Route } from './net.ts';
import { F1, halfOf } from './pyr.ts';
import { whyAngle, whyStraight } from './whys.ts';

/** たした長さ（小数で打ったときは、小数のまま） */
const plus = (a: Len, b: Len): Len => {
  const x = fin(`${a.s}+${b.s}`);
  return decOf(a, b) && x.v.length === 1 && x.v[0].n === 1 ? { v: x.v, s: nMx(x.v[0].c, true) } : x;
};
const one = (l: Len, name: string): Len => {
  if (l.v.length !== 1) throw new UserError(`${name}をたすと、√ の無い数と √ の数がまざって、1つの数になりません。整数や小数で入れてください`);
  return l;
};
/** 「開く」手と「まっすぐにする」手 */
function openAndPull(b: Builder, o: { net: (t: number, u: number) => ReturnType<ReturnType<typeof boxNet>>; from: Look; to: Look; what: string; ends: string; ng: [string, string][]; ok: string }): void {
  const mv = opening(o.net, (end) => (end ? o.to : o.from));
  b.add(say(o.what), {
    label: '面を開いて、平らにする',
    goal: '糸が通る面だけの、展開図をかく',
    desc: '面を開いても、糸の長さは変わらない',
    fig: mv.fig,
    tween: mv.tween,
    ms: mv.ms,
    fresh: true,
    why: whyStraight(),
    quiz: choose('いちばん短い長さを求めるには、まずどうする？', o.ok, o.ng),
  });
  b.add(say(`いちばん短い糸は、展開図の線分 $${o.ends}$`), {
    label: '糸をまっすぐにする',
    goal: '展開図の上で、いちばん短い線を引く',
    desc: '平らな面では、2点をむすぶ線のうち、**直線**がいちばん短い',
    fig: new Fig(o.net(1, 1), o.to).solo(),
    ms: 1100,
    fresh: true,
  });
}
const OPEN_NG: [string, string][] = [
  ['見取図の上で、長さをはかる', '見取図は、ななめの長さが本当の長さとちがって見えるよ'],
  ['立体の対角線を求める', '対角線は、立体の中を通る線。糸は、表面を通るよ'],
];

/* ---- 直方体：通る辺が決まっている ---- */

const ROUTE: Record<Route, { hinge: string; faces: string; long: [string, string, string]; short: string; tri: string; right: string }> = {
  bf: { hinge: 'BF', faces: '面 $ABFE$ と面 $BCGF$', long: ['EF', 'FG', 'EG'], short: 'AE', tri: 'AEG', right: 'E' },
  ef: { hinge: 'EF', faces: '面 $ABFE$ と面 $EFGH$', long: ['AE', 'EH', 'AH'], short: 'HG', tri: 'AHG', right: 'H' },
  bc: { hinge: 'BC', faces: '面 $ABCD$ と面 $BCGF$', long: ['AB', 'BF', 'AF'], short: 'FG', tri: 'AFG', right: 'F' },
};
/** 直方体の辺 → 長さ（よこ w、たて d、高さ h） */
const edgeLen = (e: string, w: Len, d: Len, h: Len): Len => ('AB EF HG DC'.includes(e) ? w : 'FG EH BC AD'.includes(e) ? d : h);

const rope: Part1 = {
  kind: {
    k: 'rope',
    name: '直方体にかけた糸',
    group: '最短の道',
    sub: '通る辺が決まっている',
    form: 'たて {0} cm、よこ {1} cm、高さ {2} cm の直方体で、\nA から辺 {a} を通って G までの、\nいちばん短い糸の長さは？',
    f: [F1('たて'), F1('よこ'), F1('高さ')],
    o: [{ name: '通る辺', items: [{ v: 'bf', t: 'BF' }, { v: 'bc', t: 'BC' }, { v: 'ef', t: 'EF' }] }],
    ex: [vals('rope', [3, 5, 6], ['bf']), vals('rope', [4, 6, 2], ['bc']), vals('rope', [2, 4, 3], ['ef'])],
    note: '上の面が $ABCD$、$A$ の真下が $E$ の直方体。よこが $AB$、たてが $BC$',
  },
  read(v): Job {
    const [d, w, h] = ['たて', 'よこ', '高さ'].map((n, i) => rLen(v, i, n));
    const r = v.o[0] as Route,
      R = ROUTE[r];
    const [l1, l2] = [edgeLen(R.long[0], w, d, h), edgeLen(R.long[1], w, d, h)];
    const long = one(plus(l1, l2), 'となり合う2つの長さ'),
      sh = edgeLen(R.short, w, d, h);
    const m = Math.max(N(w), N(d), N(h));
    const c = (x: number): number => Math.max(x / m, 0.3);
    const net = boxNet(c(N(w)), c(N(d)), c(N(h)), r);
    const labs: Record<string, string> = r === 'bc' ? { AB: w.s, BC: d.s, BF: h.s } : { EF: w.s, FG: d.s, AE: h.s };
    const first = (): Scene => new Fig(net(0, 0), { labs }).solo();
    return {
      text: `${T(d)}・${T(w)}・${T(h)}の直方体で、辺${R.hinge}を通る糸`,
      ask: { text: `たて ${M(d.s)} cm、よこ ${M(w.s)} cm、高さ ${M(h.s)} cm の直方体 $ABCDEFGH$ がある。頂点 $A$ から、辺 $${R.hinge}$ を通って頂点 $G$ まで、表面に糸をかける。いちばん短い糸の長さを求めよう。` },
      start: 'いちばん短い糸の長さを求める',
      pic: first,
      solve() {
        const b = steps();
        b.start(ctr(`AB=${w.s}," "BC=${d.s}," "AE=${h.s}`), { label: '問題の図', goal: 'いちばん短い糸の長さを求める', desc: `#e{赤い糸} は、${R.faces} の上を通っている`, fig: first() });
        const nl: Look = { labs: { [R.long[0]]: l1.s, [R.long[1]]: l2.s, [R.short]: sh.s } };
        openAndPull(b, { net, from: { labs }, to: nl, what: `糸が通る、${R.faces} を開く`, ends: 'AG', ok: '糸が通る2つの面を、開いて平らにする', ng: [OPEN_NG[1], OPEN_NG[0], ['3つの辺の長さをたす', '辺にそって進むより、面の上をななめに進むほうが近いよ']] });
        const f = new Fig(net(1, 1), nl);
        b.add(eq(`#a{${R.long[2]}}`, `${l1.s}+${l2.s}=${long.s}`), {
          label: '展開図の長さを出す',
          goal: '直角三角形の、直角をはさむ辺の長さを求める',
          desc: `開くと、$${R.long[0]}$ と $${R.long[1]}$ が、一直線にならぶ`,
          fresh: true,
          fig: f.set({ labs: { [R.long[2]]: { v: long.s, pen: 'a' }, [R.long[0]]: null, [R.long[1]]: null } }).solo({ lines: { [R.long[2]]: { pen: 'a', w: 3.6, hot: true } } }),
          quiz: chooseVal(`$${R.long[2]}$ の長さは、どれ？`, M(long.s), [
            [M(hypOf(l1, l2).s), '開いたあとは、2つの辺が一直線にならぶよ。直角三角形にはならない'],
            [M(l1.s), `それは $${R.long[0]}$ だけの長さ。となりの面の分もあるよ`],
            [M(plus(l1, sh).s), '開いた図で、どの辺とどの辺がまっすぐならんでいるかな'],
          ]),
        });
        const x = take(b, f, {
          legs: [R.long[2], R.short],
          hyp: 'AG',
          v: { [R.long[2]]: long, [R.short]: sh },
          goal: '展開図の中に、$AG$ が斜辺の直角三角形を見つける',
          desc: `展開図は長方形。$AG$ は、その対角線になっている`,
          say: `展開図は長方形なので、$△${R.tri}$ は $∠${R.right}=90°$ の直角三角形`,
          quiz: askTri('AG', R.tri, [
            r === 'bf' ? ['ABF', '$ABF$ は、手前の面だけの三角形。$G$ が入っていないよ'] : r === 'ef' ? ['AEF', '$AEF$ は、手前の面だけの三角形。$G$ が入っていないよ'] : ['ABC', '$ABC$ は、上の面だけの三角形。$G$ が入っていないよ'],
            r === 'bf' ? ['BFG', '$BFG$ は、右の面だけの三角形。$A$ が入っていないよ'] : r === 'ef' ? ['EFG', '$EFG$ は、下の面だけの三角形。$A$ が入っていないよ'] : ['BCG', '$BCG$ は、右の面だけの三角形。$A$ が入っていないよ'],
          ]),
        });
        const edge = N(l1) + N(l2) + N(sh);
        return fits(b.done({ answer: cm(x.s), check: `辺にそって進むと、$${l1.s}+${l2.s}+${sh.s}$ で${about(edge)} cm。求めた長さは${about(N(x))} cm で、それより短い`, doneGoal: 'いちばん短い長さが求まった！' }));
      },
    };
  },
};
const about = (x: number): string => {
  const r = Math.round(x * 10) / 10;
  return Math.abs(x - r) < 1e-9 ? ` $${r}$` : `、およそ $${r}$`;
};

/* ---- 直方体：3通りをくらべる ---- */

const ropem: Part1 = {
  kind: {
    k: 'ropem',
    name: '表面の最短距離',
    group: '最短の道',
    sub: '開き方をくらべる',
    form: 'たて {0} cm、よこ {1} cm、高さ {2} cm の直方体で、\nA から G まで、表面を通る最短の距離は？',
    f: [F1('たて'), F1('よこ'), F1('高さ')],
    ex: [vals('ropem', [2, 4, 3]), vals('ropem', [3, 4, 5]), vals('ropem', [2, 2, 2])],
    note: '通る辺が決まっていないとき。3通りの開き方をくらべる',
  },
  read(v): Job {
    const [d, w, h] = ['たて', 'よこ', '高さ'].map((n, i) => rLen(v, i, n));
    const m = Math.max(N(w), N(d), N(h));
    const c = (x: number): number => Math.max(x / m, 0.3);
    const labs = { EF: w.s, FG: d.s, AE: h.s };
    const mk = (): Fig => boxFig(N(w), N(d), N(h), { labs, dots: 'AG' });
    const plan = (['bf', 'ef', 'bc'] as const).map((r) => {
      const R = ROUTE[r];
      const [l1, l2, sh] = [edgeLen(R.long[0], w, d, h), edgeLen(R.long[1], w, d, h), edgeLen(R.short, w, d, h)];
      const long = one(plus(l1, l2), 'となり合う2つの長さ');
      return { r, R, l1, l2, sh, long, x: hypOf(long, sh), net: boxNet(c(N(w)), c(N(d)), c(N(h)), r) };
    });
    return {
      text: `${T(d)}・${T(w)}・${T(h)}の直方体の表面の最短距離`,
      ask: { text: `たて ${M(d.s)} cm、よこ ${M(w.s)} cm、高さ ${M(h.s)} cm の直方体 $ABCDEFGH$ がある。頂点 $A$ から頂点 $G$ まで、**表面だけ**を通って行くとき、いちばん短い距離を求めよう。` },
      start: '表面を通る、いちばん短い距離を求める',
      pic: () => mk().solo(),
      solve() {
        const b = steps();
        b.start(ctr(`AB=${w.s}," "BC=${d.s}," "AE=${h.s}`), { label: '問題の図', goal: '表面を通る、いちばん短い距離を求める', desc: 'どの辺を通るかは、決まっていない。となり合う2つの面の開き方をくらべる', fig: mk().solo() });
        const S = plan.map((p) => nMx(sqOf(p.x), decOf(d, w, h)));
        plan.forEach((p, i) => {
          const to: Look = { labs: { [p.R.long[0]]: p.l1.s, [p.R.long[1]]: p.l2.s, [p.R.short]: p.sh.s } };
          const straight = (t: number, u: number) => p.net(t, i === 0 ? u : 1);
          const mv = opening((t) => straight(t, 1), (end) => (end ? to : { labs: {} }));
          b.group({
            label: `辺 ${p.R.hinge} を通る道`,
            goal: `辺 $${p.R.hinge}$ で開いて、直線の長さの2乗を求める`,
            desc: `$AG^2=${S[i]}$`,
            quiz: chooseVal(`この展開図で、$AG^2$ を表す式は？`, M(`(${p.l1.s}+${p.l2.s})^2+${powMx(p.sh.s)}`), [
              [M(`${powMx(p.l1.s)}+${powMx(p.l2.s)}+${powMx(p.sh.s)}`), 'それは、箱の中を通る対角線の式。一直線にならぶ2つは、先にたそう'],
              [M(`(${p.l1.s}+${p.sh.s})^2+${powMx(p.l2.s)}`), '開いた図で、一直線にならんでいる2つの辺は、どれかな'],
              [M(`${powMx(p.l1.s)}+${powMx(p.sh.s)}`), 'それは、1つの面だけの対角線だよ'],
            ]),
          });
          b.step(eq('AG^2', `(${p.l1.s}+${p.l2.s})^2+${powMx(p.sh.s)}`), {
            label: `辺 ${p.R.hinge} で開く`,
            desc: `$${p.R.long[0]}$ と $${p.R.long[1]}$ が一直線にならぶ。$△${p.R.tri}$ は直角三角形`,
            fig: mv.fig,
            tween: mv.tween,
            ms: mv.ms,
            fresh: true,
            ...(i === 0 ? { why: whyStraight() } : {}),
          });
          b.step(eq('AG^2', S[i]), { label: '計算する', desc: `$${powMx(p.long.s)}+${powMx(p.sh.s)}=${nMx(sqOf(p.long))}+${nMx(sqOf(p.sh))}=${S[i]}$`, fig: new Fig(p.net(1, 1), { labs: { [p.R.long[2]]: { v: p.long.s, pen: 'a' }, [p.R.short]: { v: p.sh.s, pen: 'c' } }, lines: { [p.R.long[2]]: { pen: 'a', w: 3.4 }, [p.R.short]: { pen: 'c', w: 3.4 } } }).solo() });
        });
        const k = plan.reduce((a, p, i) => (N(p.x) < N(plan[a].x) - 1e-9 ? i : a), 0);
        const tie = plan.filter((p) => Math.abs(N(p.x) - N(plan[k].x)) < 1e-9);
        const best = plan[k];
        const low: Look = { labs: { [best.R.long[2]]: { v: best.long.s, pen: 'a' }, [best.R.short]: { v: best.sh.s, pen: 'c' } } };
        const all = tie.length === 3;
        const sorted = [...new Set([...plan].sort((x, y) => N(x.x) - N(y.x)).map((p) => nMx(sqOf(p.x), decOf(d, w, h))))];
        b.add(ctr(all ? `${S[0]}=${S[1]}=${S[2]}` : sorted.join('<')), {
          label: '3通りをくらべる',
          goal: '2乗がいちばん小さい道をえらぶ',
          desc: all ? 'どの開き方でも、同じ長さになる' : `いちばん小さいのは $${S[k]}$。辺 $${tie.map((p) => p.R.hinge).join('$ か $')}$ を通る道`,
          fresh: true,
          fig: new Fig(best.net(1, 1), low).solo(),
          /* 3つの式がならぶ説明なので、3つとも求めたあとに置く（先に出すと、問いの答えが見えてしまう） */
          why: whyThree(w, d, h),
          ...(all ? {} : { quiz: chooseVal('いちばん短い道の $AG^2$ は？', M(S[k]), [...sorted.slice(1).reverse().map((s): [string, string] => [M(s), 'もっと短い道があるよ。3つの数をくらべよう']), [M(nMx(sq3(w, d, h))), 'それは、箱の中を通る対角線の2乗。表面は通れないよ']]) }),
        });
        b.group({ label: '長さになおす', goal: '$AG$ の長さを求める', desc: `$AG=${best.x.s}$`, quiz: chooseVal('$AG$ の長さは、どれ？', M(best.x.s), [[M(S[k]), 'それは2乗した数。長さになおそう'], [M(`${best.l1.s}+${best.l2.s}+${best.sh.s}`), 'それは、辺にそって進む長さだよ'], [M(nMx(Q(sqOf(best.x).n, sqOf(best.x).d * 2))), '√ は、半分にすることではないよ']]) });
        rootRows(b, 'AG', S[k], best.x, new Fig(best.net(1, 1), { ...low, labs: { ...low.labs, AG: { v: best.x.s, pen: 'e', hot: true } } }).solo());
        return fits(b.done({ answer: cm(best.x.s), check: `短くなるのは、いちばん長い辺だけをまっすぐ残して、短い2つの辺をつなげたとき。${all ? 'この立体は、3つの辺が等しいので、どの道も同じ' : `いちばん長い ${M([w, d, h].reduce((p, q) => (N(q) > N(p) ? q : p)).s)} が、たさずに残っている`}`, doneGoal: 'いちばん短い距離が求まった！' }));
      },
    };
  },
};
const sq3 = (...l: Len[]): ReturnType<typeof sqOf> => {
  const q = l.map(sqOf);
  return Q(q[0].n * q[1].d * q[2].d + q[1].n * q[0].d * q[2].d + q[2].n * q[0].d * q[1].d, q[0].d * q[1].d * q[2].d);
};
const whyThree = (w: Len, d: Len, h: Len): Why =>
  why('なぜ、3通りもくらべるの？', '面の開き方がちがうと、**たす2つの辺の組**が変わる。だから、直線の長さも変わる。', [
    { lines: [ctr(`(${w.s}+${d.s})^2+${powMx(h.s)}`), ctr(`(${h.s}+${d.s})^2+${powMx(w.s)}`), ctr(`(${w.s}+${h.s})^2+${powMx(d.s)}`)], note: 'たてとよこ、高さとたて、よこと高さ。組み合わせは3通り' },
    { text: '左の面や奥の面を先に通る道もあるが、向きが反対なだけで、この3つのどれかと同じ長さになる。' },
  ], '1つの開き方だけで答えない。通る辺が決まっていない問題では、かならずくらべよう。');
/** √n を、簡単な形にする行 */
function rootRows(b: Builder, un: string, x2: string, x: Len, fig: Scene): void {
  const r = `√{${x2}}`;
  b.step(eq(un, r), { label: '平方根になおす', desc: `$${un}$ は長さだから正の数`, why: whyPlus(un, x2, x.s), fresh: true, ...(x.s === r ? { fig } : {}) });
  if (x.s !== r) b.step(eq(un, x.s), { label: x.s.includes('√') ? '√の中を簡単にする' : '√をはずす', desc: x.s.includes('√') ? `$${r}=${x.s}$` : `$${powMx(x.s)}=${x2}$ だから、$${r}=${x.s}$`, fig });
}

/* ---- 角柱・円柱に1周まく糸 ---- */

const PN = { t3: [3, '正三角柱', 'D'], t4: [4, '正四角柱', 'E'], t6: [6, '正六角柱', 'G'] } as const;
const ropet: Part1 = {
  kind: {
    k: 'ropet',
    name: '角柱に1周まく糸',
    group: '最短の道',
    sub: '側面を1周する',
    form: '底面の1辺が {0} cm、高さが {1} cm の{a}に、\n側面を1周まく最短の糸の長さは？',
    f: [F1('底面の1辺'), F1('高さ')],
    o: [{ name: '立体', items: [{ v: 't3', t: '正三角柱' }, { v: 't4', t: '正四角柱' }, { v: 't6', t: '正六角柱' }] }],
    ex: [vals('ropet', [4, 5], ['t3']), vals('ropet', [2, 6], ['t4']), vals('ropet', [3, 6], ['t6'])],
    note: '上の頂点から、側面を1周して、真下の頂点まで',
  },
  read(v): Job {
    const a = rLen(v, 0, '底面の1辺'),
      h = rLen(v, 1, '高さ');
    const [n, nm, D] = PN[v.o[0] as keyof typeof PN];
    const P = fin(`${a.s}×${n}`);
    const per: Len = decOf(a) ? lenOf(P.v, nMx(P.v[0].c, true)) : P;
    const s = shapeTube(N(per), N(h));
    const net = tubeNet(n, s[0] / n, s[1], D);
    const first = (): Scene => new Fig(net(0, 0), { labs: { [`A${D}`]: h.s } }).solo();
    const D2 = `${D}′`;
    return {
      text: `底面の1辺${T(a)}・高さ${T(h)}の${nm}に1周まく糸`,
      ask: { text: `底面の1辺が ${M(a.s)} cm、高さが ${M(h.s)} cm の${nm}がある。上の頂点 $A$ から、側面を1周して、真下の頂点 $${D}$ まで糸をまく。いちばん短い糸の長さを求めよう。` },
      start: '1周まいた、いちばん短い糸の長さを求める',
      pic: first,
      solve() {
        const b = steps();
        b.start(ctr(`"底面の1辺 "${a.s}," 高さ "${h.s}`), { label: '問題の図', goal: '1周まいた、いちばん短い糸の長さを求める', desc: `#e{赤い糸} は、${n}つの側面をぜんぶ通って、1周している`, fig: first() });
        const nl: Look = { labs: { [`A${D}`]: h.s } };
        openAndPull(b, { net, from: nl, to: nl, what: `$A${D}$ で切って、側面を開く。側面は、1つの長方形になる`, ends: `A${D2}`, ok: '側面を開いて、1つの長方形にする', ng: [OPEN_NG[0], [`高さ $A${D}$ をはかる`, '糸は、まっすぐ下りずに、1周しているよ'], OPEN_NG[1]] });
        const f = new Fig(net(1, 1), nl);
        b.add(eq(`#a{${D}${D2}}`, `${a.s}×${n}=${per.s}`), {
          label: '長方形のよこを出す',
          goal: '底面のまわりの長さを求める',
          desc: `よこの長さは、底面のまわりの長さ。${M(a.s)} cm の辺が${n}つ`,
          fresh: true,
          fig: f.set({ labs: { [D + D2]: { v: per.s, pen: 'a' } } }).solo({ lines: { [D + D2]: { pen: 'a', w: 3.6, hot: true } } }),
          quiz: chooseVal('長方形のよこの長さは、どれ？', M(per.s), [[M(a.s), 'それは、側面1つ分のよこの長さだよ'], [M(fin(`${a.s}×${n - 1}`).s), `側面は、ぜんぶで${n}つあるよ`], [M(fin(`${a.s}×${a.s}`).s), '同じ長さを2回かけていないかな。まわりの長さは、辺をたしていくよ']]),
          why: why('なぜ、よこが底面のまわりの長さなの？', `側面を開いた長方形のよこの辺は、組み立てると、**底面のふちにぴったり重なる**。`, [{ fig: f.solo({ lines: { [D + D2]: { pen: 'a', w: 3.6 } } }), note: `青い線をぐるっと折ると、底面の${n}つの辺になる` }]),
        });
        const x = tubeTri(b, f, D, per, h);
        return fits(b.done({ answer: cm(x.s), check: `まわりの長さ ${M(per.s)} cm と、高さ ${M(h.s)} cm の、どちらよりも長く、たした長さより短い。糸の長さは${about(N(x))} cm`, doneGoal: 'いちばん短い長さが求まった！' }));
      },
    };
  },
};
/** 開いた側面の形（よこ・たて） */
const shapeTube = (w: number, h: number): [number, number] => {
  const m = Math.max(w, h);
  return [Math.max(w / m, 0.45), Math.max(h / m, 0.3)];
};
const tubeTri = (b: Builder, f: Fig, D: string, per: Len, h: Len): Len =>
  take(b, f, {
    legs: [`${D}${D}′`, `A${D}`],
    hyp: `A${D}′`,
    v: { [`${D}${D}′`]: per, [`A${D}`]: h },
    goal: '展開図の中に、糸が斜辺の直角三角形を見つける',
    desc: '開いた側面は長方形。糸は、その対角線になっている',
    say: `長方形の角は直角。$△A${D}${D}′$ は、$∠${D}=90°$ の直角三角形`,
    quiz: choose(`糸 $A${D}′$ は、直角三角形のどの辺？`, '斜辺', [
      ['直角をはさむ辺', '直角は、長方形のかどにあるよ。糸は、その向かいにあるかな'],
      ['どの辺でもない', '長方形を、糸で2つに切った形を見てみよう'],
    ]),
  });

const ropec: Part1 = {
  kind: {
    k: 'ropec',
    name: '円柱に1周まく糸',
    group: '最短の道',
    sub: '側面を1周する',
    form: '底面の{a}が {0} cm、高さが {1} cm の円柱に、\n側面を1周まく最短の糸の長さは？',
    f: [F1('底面の長さ'), { name: '高さ', keys: ['root', 'frac', 'π'], ops: '.', size: 's' }],
    o: [{ name: '底面のわかっているもの', items: [{ v: 'c', t: '円周' }, { v: 'r', t: '半径' }] }],
    ex: [vals('ropec', [12, 5], ['c']), vals('ropec', [8, 6], ['c']), vals('ropec', [4, '6π'], ['r'])],
    note: '上の点から、側面を1周して、真下の点まで。高さは $6π$ のようにも打てる',
  },
  read(v): Job {
    const byR = v.o[0] === 'r';
    const a = rLen(v, 0, byR ? '半径' : '円周');
    const src = nodesStr(v.f[1]);
    const hpi = /π/.test(src);
    let h: Len;
    if (hpi) {
      const m = /^(\d+(?:\.\d+)?|\[\d+\/\d+\])?π$/.exec(src);
      if (!m) throw new UserError('高さは、6 や 6π のような形で入れてください');
      h = fin(m[1] ?? '1');
      if (N(h) <= 0) throw new UserError('高さは、0 より大きい数にしてください');
      if (N(h) > 99) throw new UserError('高さは、99π までの数にしてください');
    } else h = rLen(v, 1, '高さ');
    if (!byR && hpi) throw new UserError('円周が分かっているときは、高さは π の無い数で入れてください');
    if (byR) {
      ratOf(a, '半径');
      ratOf(h, '高さ');
    }
    const hs = hpi ? piS(h.s) : h.s;
    const circ = byR ? fin(`2×${a.s}`) : a;
    const cs = byR ? piS(circ.s) : circ.s;
    const s = shapeTube(N(circ) * (byR ? Math.PI : 1), N(h) * (hpi ? Math.PI : 1));
    const net = tubeNet(0, s[0], s[1], 'B');
    const nl: Look = { labs: { AB: hs } };
    const first = (): Scene => new Fig(net(0, 0), nl).solo();
    return {
      text: `${byR ? '半径' : '円周'}${T(a)}・高さ${T(hs)}の円柱に1周まく糸`,
      ask: { text: `底面の${byR ? '半径' : '円周'}が ${M(a.s)} cm、高さが ${M(hs)} cm の円柱がある。上の点 $A$ から、側面を1周して、真下の点 $B$ まで糸をまく。いちばん短い糸の長さを求めよう。` },
      start: '1周まいた、いちばん短い糸の長さを求める',
      pic: first,
      solve() {
        const b = steps();
        b.start(ctr(`"底面の${byR ? '半径' : '円周'} "${a.s}," 高さ "${hs}`), { label: '問題の図', goal: '1周まいた、いちばん短い糸の長さを求める', desc: '#e{赤い糸} は、側面をぐるっと1周して、真下の $B$ に着く', fig: first() });
        openAndPull(b, { net, from: nl, to: nl, what: '$AB$ で切って、側面を開く。側面は、1つの長方形になる', ends: 'AB′', ok: '側面を開いて、長方形にする', ng: [OPEN_NG[0], ['高さ $AB$ をはかる', '糸は、まっすぐ下りずに、1周しているよ'], ['側面を、おうぎ形に開く', 'おうぎ形になるのは円錐。円柱の側面は、開くとどんな形かな']] });
        const f = new Fig(net(1, 1), nl);
        b.add(eq('#a{BB′}', byR ? `2π×${a.s}=${cs}` : cs), {
          label: '長方形のよこを出す',
          goal: '底面の円周の長さを求める',
          desc: byR ? `よこの長さは、底面の円周と同じ。円周は $2π×$半径` : 'よこの長さは、底面の円周と同じ',
          fresh: true,
          fig: f.set({ labs: { 'BB′': { v: cs, pen: 'a' } } }).solo({ lines: { 'BB′': { pen: 'a', w: 3.6, hot: true } } }),
          quiz: byR
            ? chooseVal('長方形のよこの長さは、どれ？', M(cs), [[M(piS(a.s)), '円周は「直径×円周率」。半径のままになっていないかな'], [M(piS(fin(powMx(a.s)).s)), 'それは円の面積だよ'], [M(circ.s), 'それは直径の長さ。1周の長さは、もっと長いよ']])
            : chooseVal('長方形のよこの長さは、どれ？', M(cs), [[M(piS(a.s)), `${M(a.s)} cm は、もう円周の長さだよ。$π$ をかけなくていい`], [M(hs), 'それは高さ。長方形のたての長さだよ'], [M(fin(`${a.s}×2`).s), '1周の長さは、円周そのものだよ']]),
          why: why('なぜ、よこが円周なの？', '側面を開いた長方形のよこの辺は、組み立てると、**底面の円のふちにぴったり重なる**。', [{ fig: f.solo({ lines: { 'BB′': { pen: 'a', w: 3.6 } } }), note: '青い線をまるめると、底面の円になる' }]),
        });
        let ans: string, val: number;
        if (!byR) {
          const x = tubeTri(b, f, 'B', circ, h);
          [ans, val] = [x.s, N(x)];
        } else {
          /* π のついた長さ：2乗すると π² が出る。どちらの辺にも π があれば、√ の外に出せる */
          f.n++;
          const p = puller(f, { legs: ['BB′', 'AB'], hyp: 'AB′' }, s[0], s[1]);
          b.group({ label: '直角三角形を見つける', goal: '展開図の中に、糸が斜辺の直角三角形を見つける', desc: '開いた側面は長方形。糸は、その対角線になっている', quiz: choose('糸 $AB′$ は、直角三角形のどの辺？', '斜辺', [['直角をはさむ辺', '直角は、長方形のかどにあるよ。糸は、その向かいにあるかな'], ['どの辺でもない', '長方形を、糸で2つに切った形を見てみよう']]) });
          b.step(say('長方形の角は直角。$△ABB′$ は、$∠B=90°$ の直角三角形'), { label: '直角三角形を見つける', desc: '糸 $AB′$ が、斜辺になっている', fig: p.find(), fresh: true, why: why('なぜ、角 $B$ は直角なの？', '円柱の高さ $AB$ は、底面に垂直。開いても角の大きさは変わらないので、**よこの $BB′$ とも垂直**になる。', [{ fig: f.solo({ lines: { 'BB′': { pen: 'a', w: 3.6 }, AB: { pen: 'c', w: 3.6 } } }), note: '側面を開いた形は長方形。4つの角は、どれも直角' }]) });
          const X = hpi ? hypOf(circ, h) : null;
          const A2 = nMx(sqOf(circ)),
            H2 = nMx(sqOf(h));
          b.group({
            label: '三平方の定理を使う',
            goal: '糸の長さの、2乗を求める',
            desc: '直角をはさむ2辺の、2乗の和を計算する',
            quiz: chooseVal('$AB′$ を求める式は、どれ？', M(`AB′^2=(${cs})^2+${hpi ? `(${hs})^2` : powMx(hs)}`), [[M(`AB′=${cs}+${hs}`), '長さをそのままたすのではなく、2乗した数どうしの関係だよ'], [M(`AB′^2=(${piS(a.s)})^2+${hpi ? `(${hs})^2` : powMx(hs)}`), 'よこの長さは、円周（直径×円周率）だったね']]),
          });
          b.step(eq('#b{AB′^2}', `#a{(${cs})^2}+#c{${hpi ? `(${hs})^2` : powMx(hs)}}`), { label: '辺の長さを当てはめる', desc: `よこは $${cs}$、たては $${hs}$`, fig: p.show({ 'BB′': cs, AB: hs, 'AB′': '?' }), fresh: true });
          b.step(eq('#b{AB′^2}', `#a{${A2}π^2}+#c{${H2}${hpi ? 'π^2' : ''}}`), { label: '2乗を計算する', desc: `$(${cs})^2=${A2}π^2$。$π$ も2乗する` });
          if (X) {
            const s2 = nMx(sqOf(X));
            b.step(eq('#b{AB′^2}', `${s2}π^2`), { label: 'まとめる', desc: `$π^2$ が、合わせて $${s2}$ 個分` });
            ans = piS(X.s);
            val = N(X) * Math.PI;
            b.add(eq('#b{AB′}', ans), { label: '正の平方根をとる', goal: `2乗して $${s2}π^2$ になる、正の数を求める`, desc: `$${s2}=${X.s.includes('√') ? `(${X.s})^2` : powMx(X.s)}$ なので、$AB′=${ans}$`, why: whyPlus('AB′', `${s2}π^2`, ans), fig: p.show({ 'BB′': cs, AB: hs, 'AB′': { v: ans, hot: true } }), quiz: chooseVal('$AB′$ の長さは、どれ？', M(ans), [[M(`${s2}π`), '$π^2$ だけでなく、前の数も、2乗する前にもどそう'], [M(X.s), '$π$ も2乗されていたね。もとの長さにも $π$ がつくよ'], [M(piS(fin(`${circ.s}+${h.s}`).s)), 'それは、2辺をたした長さ。斜辺は、もっと短いよ']]) });
          } else {
            ans = `√{${A2}π^2+${H2}}`;
            val = Math.sqrt((N(circ) * Math.PI) ** 2 + N(h) ** 2);
            b.add(eq('#b{AB′}', ans), { label: '正の平方根をとる', goal: '糸の長さを、√ を使って表す', desc: `$${A2}π^2$ と $${H2}$ は、まとめられない。√ の中は、このままにする`, why: whyPlus('AB′', `${A2}π^2+${H2}`, ans), fig: p.show({ 'BB′': cs, AB: hs, 'AB′': '?' }), quiz: chooseVal('$AB′$ の長さは、どれ？', M(ans), [[M(`${cs}+${hs}`), '√ は、たし算の1つずつには分けられないよ'], [M(`${A2}π^2+${H2}`), 'それは $AB′$ の2乗。長さになおそう']]) });
            /* √(36π²+64) のように、2つの項に同じ平方数がかかっているときは、2√(9π²+16) まで直すのが答えの形 */
            const [na, nh] = [sqOf(circ), sqOf(h)];
            let k = 1;
            if (na.d === 1 && nh.d === 1) for (let i = 2; i * i <= nh.n; i++) if (na.n % (i * i) === 0 && nh.n % (i * i) === 0) k = i;
            if (k > 1) {
              const [a3, h3] = [na.n / (k * k), nh.n / (k * k)];
              const p3 = `${a3 === 1 ? '' : a3}π^2`;
              ans = `${k}√{${p3}+${h3}}`;
              b.add(eq('#b{AB′}', ans), {
                label: '√の外に出す',
                goal: '√ の中を、できるだけ簡単にする',
                desc: `$${A2}$ も $${H2}$ も $${k * k}$ でわれる。$√{${k * k}}=${k}$ を外に出す`,
                fig: p.show({ 'BB′': cs, AB: hs, 'AB′': '?' }),
                quiz: chooseVal('√ の中を簡単にすると？', M(ans), [[M(`${k * k}√{${p3}+${h3}}`), `$${k * k}$ は、√ の外に出ると $${k}$ になるよ`], [M(`${k}√{${p3}+${H2}}`), `$${H2}$ のほうも、$${k * k}$ でわろう`]]),
              });
            }
          }
        }
        return fits(b.done({ answer: cm(ans), check: `およその数でたしかめる。円周は${about(N(circ) * (byR ? Math.PI : 1))}、高さは${about(N(h) * (hpi ? Math.PI : 1))}、糸は${about(val)}。糸は、円周より長く、2つをたした長さより短い`, doneGoal: 'いちばん短い長さが求まった！' }));
      },
    };
  },
};

/* ---- 円錐に1周まく糸 ---- */

const cone2: Part1 = {
  kind: {
    k: 'cone2',
    name: '円錐に1周まく糸',
    group: '最短の道',
    sub: '側面のおうぎ形を使う',
    form: '底面の半径が {0} cm、母線 OA が {1} cm の円錐に、\nA から側面を1周して、{a}まで\nまく最短の糸の長さは？',
    f: [F1('半径'), F1('母線')],
    o: [{ name: '着く所', items: [{ v: 'all', t: 'もとの A ' }, { v: 'mid', t: 'OA の真ん中' }] }],
    ex: [vals('cone2', [2, 8], ['all']), vals('cone2', [3, 9], ['all']), vals('cone2', [1, 6], ['all']), vals('cone2', [2, 8], ['mid'])],
    note: '側面の中心角が $60°$・$90°$・$120°$ になる円錐を解ける（母線が半径の6倍・4倍・3倍）',
  },
  read(v): Job {
    const r = rLen(v, 0, '半径'),
      l = rLen(v, 1, '母線');
    const mid = v.o[0] === 'mid';
    if (N(l) <= N(r) + 1e-9) throw new UserError(`母線は、底面の半径（${T(r)} cm）より長くなります。母線を、もっと長くしてください`);
    const g = (360 * N(r)) / N(l);
    const G = Math.round(g);
    if (g > 180 - 1e-9) throw new UserError(`この円錐は、側面の中心角が 180° 以上になり、糸は頂点 O を通る形になってしまいます。母線を、半径の2倍より長くしてください`);
    if (Math.abs(g - G) > 1e-9 || ![60, 90, 120].includes(G)) throw new UserError(`側面の中心角が ${Math.round(g * 10) / 10}° になり、中学校の範囲では長さを求められません。母線を、半径の3倍・4倍・6倍のどれかにしてください`);
    const m = mid ? halfOf(l) : l;
    const net = coneNet(N(r) / N(l), 1, mid ? 0.5 : 1);
    const l0: Look = { labs: { OA: l.s } };
    const first = (): Scene => new Fig(net(0, 0), l0).solo();
    const end = mid ? 'M' : 'A′';
    return {
      text: `半径${T(r)}・母線${T(l)}の円錐に1周まく糸${mid ? '（中点まで）' : ''}`,
      ask: { text: `底面の半径が ${M(r.s)} cm、母線 $OA$ が ${M(l.s)} cm の円錐がある。点 $A$ から、側面を1周して、${mid ? '$OA$ の真ん中の点 $M$' : 'もとの点 $A$'} まで糸をまく。いちばん短い糸の長さを求めよう。` },
      start: '1周まいた、いちばん短い糸の長さを求める',
      pic: first,
      solve() {
        const b = steps();
        b.start(ctr(`"半径 "${r.s}," 母線 "${l.s}`), { label: '問題の図', goal: '1周まいた、いちばん短い糸の長さを求める', desc: `#e{赤い糸} は、$A$ を出て側面を1周し、${mid ? '$OA$ の真ん中の $M$ に着く' : 'もとの $A$ にもどる'}`, fig: first() });
        const nl: Look = { labs: { OA: l.s, ...(mid ? { OM: m.s } : { 'OA′': l.s }) } };
        const mv = opening(net, (e) => (e ? nl : l0));
        b.add(say('$OA$ で切って、側面を開く。側面は、おうぎ形になる'), {
          label: '側面を開く',
          goal: '側面の展開図をかく',
          desc: 'おうぎ形の半径は、母線の長さ。面を開いても、糸の長さは変わらない',
          fig: mv.fig,
          tween: mv.tween,
          ms: mv.ms,
          fresh: true,
          why: whyStraight(),
          quiz: choose('いちばん短い長さを求めるには、まずどうする？', '側面を開いて、おうぎ形にする', [['側面を開いて、長方形にする', '長方形になるのは円柱。円錐の側面は、頂点 $O$ を中心に開くよ'], ['底面の円周を求めて、答えにする', '底面のふちを回るより、側面をななめに回るほうが近いよ'], OPEN_NG[0]]),
        });
        const f = new Fig(net(1, 0), nl);
        b.group({
          label: 'おうぎ形の中心角を求める',
          goal: '三角形の形を知るために、中心角を求める',
          desc: `中心角は $${G}°$`,
          quiz: chooseVal('中心角は、何度？', M(`${G}°`), [
            [M(`${G / 2}°`), '1周は $360°$ だよ。$180°$ で計算していないかな'],
            [M(`${360 - G}°`), '割合は「半径÷母線」。残りのほうになっていないかな'],
            [M(G !== 90 ? '90°' : '60°'), G !== 90 ? 'いつも $90°$ とはかぎらないよ。計算してたしかめよう' : '「半径÷母線」を、もう一度計算してみよう'],
          ]),
        });
        b.step(eq('∠O', `360°×[${r.s}/${l.s}]`), { label: '式を立てる', desc: '中心角は、$360°$ の「半径÷母線」倍', fresh: true, fig: f.solo(), why: whyAngle(r.s, l.s, String(G)) });
        b.step(eq('∠O', `${G}°`), { label: '計算する', desc: `$360°÷${360 / G}=${G}°$。底面の半径は、母線の $[1/${360 / G}]$`, fig: f.solo({ angs: [{ a: 'AOA′', v: `${G}°`, r: 20 }] }) });
        const ang: Look['angs'] = [{ a: 'AOA′', v: `${G}°`, r: 20 }];
        const g1 = new Fig(net(1, 1), { ...nl, angs: ang });
        b.add(say(`いちばん短い糸は、展開図の線分 $A${end}$`), { label: '糸をまっすぐにする', goal: '展開図の上で、いちばん短い線を引く', desc: '平らな面では、2点をむすぶ線のうち、**直線**がいちばん短い', fig: g1.solo(), ms: 1100, fresh: true });
        const x = chord(b, g1, G, l, m, mid);
        const rim = N(r) * 2 * Math.PI;
        const chk = mid
          ? `$OA$ にそって $O$ まで上がり、$M$ まで下りると $${l.s}+${m.s}=${fin(`${l.s}+${m.s}`).s}$ cm。求めた長さは${about(N(x))} cm で、それより短い`
          : `底面のふちを1周すると${about(rim)} cm。求めた長さは${about(N(x))} cm で、それより短い`;
        return fits(b.done({ answer: cm(x.s), check: chk, doneGoal: 'いちばん短い長さが求まった！' }));
      },
    };
  },
};
/** 半径 l のおうぎ形（中心角 G）で、A から、もう1本の半径の上の O から m の点までの長さ */
function chord(b: Builder, f: Fig, G: number, l: Len, m: Len, mid: boolean): Len {
  if (G === 90) {
    const E = mid ? 'M' : 'A′';
    return take(b, f, {
      legs: ['OA', `O${E}`],
      hyp: `A${E}`,
      v: { OA: l, [`O${E}`]: m },
      goal: '展開図の中に、糸が斜辺の直角三角形を見つける',
      desc: mid ? `中心角が $90°$。$OM$ は母線の半分で $${m.s}$` : '中心角が $90°$。$OA$ と $OA′$ は、どちらも母線',
      say: `$△OA${E}$ は、$∠O=90°$ の直角${mid ? '' : '二等辺'}三角形`,
      quiz: choose(`$△OA${E}$ は、どんな三角形？`, mid ? '直角三角形' : '直角二等辺三角形', [['正三角形', '$O$ の角は、何度だったかな'], [mid ? '直角二等辺三角形' : '3辺がどれもちがう三角形', mid ? '$OA$ と $OM$ の長さは、同じかな' : '$OA$ と $OA′$ は、もとは同じ母線だよ']]),
      why: why('なぜ、直角と言えるの？', `$∠O$ は、おうぎ形の**中心角そのもの**。中心角を計算したら、$90°$ だった。`, [{ lines: [ctr('∠AOA′=90°')], note: '見た目で決めずに、計算した角度を使おう' }], '中心角がいつも $90°$ になるわけではない。かならず先に求めよう。'),
    });
  }
  const P = f.pane.p;
  const at = (a: string, c: string, t: number): readonly [number, number] => [P[a][0] + (P[c][0] - P[a][0]) * t, P[a][1] + (P[c][1] - P[a][1]) * t];
  if (G === 60 && !mid) {
    b.add([eq('AA′', `OA=${l.s}`)], {
      label: '正三角形を見つける',
      goal: '$△OAA′$ が、どんな三角形かを調べる',
      desc: '$OA=OA′$ で、その間の角が $60°$。だから、$△OAA′$ は正三角形',
      fresh: true,
      fig: f.set({ labs: { 'AA′': { v: l.s, pen: 'e' } } }).solo({ fills: [{ id: 'eqt', p: 'OAA′', pen: 'd', fill: 0.24, line: false }] }),
      quiz: choose('$△OAA′$ は、どんな三角形？', '正三角形', [['直角二等辺三角形', '$O$ の角は、何度だったかな'], ['3辺がどれもちがう三角形', '$OA$ と $OA′$ は、もとは同じ母線だよ']]),
      why: why('なぜ、正三角形と言えるの？', '2辺が等しいので、残りの2つの角も等しい。$180°$ から $60°$ をひいて半分にすると、**どの角も 60°** になる。', [{ lines: [ctr('(180°-60°)÷2=60°')], note: '3つの角がぜんぶ 60° の三角形は、正三角形' }]),
    });
    return l;
  }
  if (G === 60) {
    /* M は OA′ の真ん中。△OAA′ が正三角形なので、AM は、その高さ */
    f.set({ lines: { 'AA′': { pen: 'g', w: 1.8, dash: true } } });
    return take(b, f, {
      legs: ['OM', 'AM'],
      hyp: 'OA',
      v: { OM: m, OA: l },
      goal: '展開図の中に、$AM$ が辺の直角三角形を見つける',
      desc: '$△OAA′$ は正三角形。$M$ は $OA′$ の真ん中なので、$AM$ は高さになる',
      say: '$△OAA′$ は正三角形。だから、$△OAM$ は $∠M=90°$ の直角三角形',
      quiz: choose('$△OAA′$ は、どんな三角形？', '正三角形', [['直角二等辺三角形', '$O$ の角は、何度だったかな'], ['3辺がどれもちがう三角形', '$OA$ と $OA′$ は、もとは同じ母線だよ']]),
      why: why('なぜ、角 M は直角なの？', '正三角形で、頂点と、向かいの辺の**真ん中**を結ぶ線は、その辺に**垂直**になる。', [{ lines: [ctr('OA=AA′'), ctr('OM=A′M')], note: '$AM$ は共通なので、$△OAM$ と $△A′AM$ は合同。となり合う等しい2つの角の和が 180° だから、どちらも 90°' }]),
    });
  }
  if (!mid) {
    /* 120°：中心から垂線 OH を引く */
    f.pane = { ...f.pane, p: { ...P, H: at('A', 'A′', 0.5) } };
    f.set({ lines: { OH: { pen: 'c', w: 2.6 } }, angs: [], labs: { 'OA′': null } });
    const ah = take(b, f, {
      legs: ['AH', 'OH'],
      hyp: 'OA',
      v: { OA: l },
      want: 'AH',
      ratio: { t: '30', part: ['√3', '1', '2'] },
      goal: '二等辺三角形を、半分の直角三角形に分ける',
      desc: '$O$ から $AA′$ に垂線 $OH$ を引く。$∠AOH=120°÷2=60°$',
      say: '$△OAH$ は、$∠H=90°$、$∠O=60°$、$∠A=30°$ の直角三角形',
      quiz: choose('$△OAA′$ の中に直角三角形を作るには？', '$O$ から $AA′$ に垂線を引く', [['$A$ から $A′$ に線を引く', 'その線は、もう引いてある糸だよ'], ['$O$ から弧の真ん中まで線を引き、$A$ と結ぶ', '直角ができるかな。$AA′$ に垂直な線を考えよう']]),
      why: why('なぜ、60° になるの？', '$OA=OA′$ の二等辺三角形では、頂点から底辺に引いた垂線が、**頂点の角を半分**にする。', [{ lines: [ctr('∠AOH=120°÷2=60°'), ctr('∠OAH=180°-90°-60°=30°')], note: '30°・60°・90° の三角形なので、3辺の比が使える' }]),
    });
    const x = fin(`${ah.s}×2`);
    b.add(eq('AA′', `${ah.s}×2=${x.s}`), { label: '2倍して、全体にする', goal: '$AA′$ の長さを求める', desc: '$H$ は $AA′$ の真ん中なので、$AA′$ は $AH$ の2倍', fresh: true, fig: f.set({ labs: { AH: null, 'AA′': { v: x.s, pen: 'e', hot: true } } }).solo(), quiz: chooseVal('$AA′$ の長さは、どれ？', M(x.s), [[M(ah.s), 'それは半分の $AH$ の長さだよ'], [M(fin(`${l.s}×2`).s), '母線2本分より、糸は短くなるよ']]) });
    return x;
  }
  /* 120° で真ん中まで：OA′ を O の先へのばして、A から垂線 AK を引く */
  const K = at('O', 'A′', -0.5);
  f.pane = { ...f.pane, p: { ...P, K }, ext: [...(f.pane.ext ?? []), K] };
  f.set({ angs: [], lines: { OK: { pen: 'g', w: 1.8, dash: true }, AK: { pen: 'c', w: 2.4 } } });
  const ok = halfOf(l),
    ak = fin(`${ok.s}×√{3}`),
    mk = fin(`${ok.s}+${m.s}`);
  f.n++;
  const p = puller(f, { legs: ['OK', 'AK'], hyp: 'OA' }, 1, Math.sqrt(3));
  b.group({ label: '外がわに直角三角形を作る', goal: '$A$ から、$MO$ をのばした線に垂線を引く', desc: '$∠AOK=180°-120°=60°$ なので、$30°$・$60°$・$90°$ の三角形', quiz: choose('$AM$ を斜辺にする直角三角形を作るには？', '$A$ から、$MO$ をのばした直線に垂線を引く', [['$△OAM$ に、そのまま三平方の定理を使う', '$O$ の角は $120°$。直角三角形ではないよ'], ['$O$ から $AM$ に垂線を引く', 'その垂線の長さは、すぐには分からないよ']]) });
  b.step(say('$A$ から、$MO$ をのばした直線に垂線 $AK$ を引く'), { label: '垂線を引く', desc: '$∠AOK=180°-120°=60°$。$△AOK$ は $30°$・$60°$・$90°$ の三角形', fig: p.find(), fresh: true, why: why('なぜ、外がわに線を引くの？', '三平方の定理が使えるのは、**直角三角形だけ**。$△OAM$ の $∠O$ は $120°$ なので、そのままでは使えない。', [{ lines: [ctr('∠AOK=180°-120°=60°')], note: '一直線の角 180° から、中心角をひく' }, { text: '$A$ から垂線を引くと、$△AOK$ と、大きい $△AMK$ の、2つの直角三角形ができる。' }]) });
  b.step([eq('#a{OK}', `[1/2]×${l.s}=${ok.s}`), eq('#c{AK}', `${ok.s}×√{3}=${ak.s}`)], { label: '3辺の比を使う', desc: '$OK:OA:AK=1:2:√{3}$', fig: p.show({ OA: l.s, OK: ok.s, AK: { v: ak.s, hot: true } }), fresh: true });
  f.set({ labs: { OK: { v: ok.s, pen: 'a' }, AK: { v: ak.s, pen: 'c' }, OA: null } });
  b.add(eq('MK', `${m.s}+${ok.s}=${mk.s}`), { label: '底辺をたす', goal: '大きい直角三角形の、底辺の長さを求める', desc: '$MK=OM+OK$', fresh: true, fig: f.solo({ lines: { MK: { pen: 'a', w: 3.4, hot: true } } }) });
  f.set({ labs: { OK: null, OM: null, MK: { v: mk.s, pen: 'a' } } });
  return take(b, f, { legs: ['MK', 'AK'], hyp: 'AM', v: { MK: mk, AK: ak }, goal: '糸 $AM$ が斜辺の直角三角形を見つける', desc: '求めた $MK$ と $AK$ で、直角三角形ができる', say: '$△AMK$ は、$∠K=90°$ の直角三角形', quiz: askTri('AM', 'AMK', [['OAM', '$OAM$ の $∠O$ は $120°$。直角三角形ではないよ'], ['OAK', 'それは、さっき使った三角形。$AM$ が入っていないよ']]) });
}

/* ---- 正四面体の表面 ---- */

const ropeh: Part1 = {
  kind: {
    k: 'ropeh',
    name: '正四面体にかけた糸',
    group: '最短の道',
    sub: '2つの正三角形を開く',
    form: '1辺が {0} cm の正四面体 ABCD で、A から辺 BC を\n通って D までの、いちばん短い糸の長さは？',
    f: [F1('1辺')],
    ex: [vals('ropeh', [6]), vals('ropeh', [4]), vals('ropeh', [5])],
  },
  read(v): Job {
    const a = rLen(v, 0, '1辺');
    const net = tetraNet();
    const l0: Look = { labs: { AB: a.s } };
    const first = (): Scene => new Fig(net(0, 0), l0).solo();
    return {
      text: `1辺${T(a)}cmの正四面体にかけた糸`,
      ask: { text: `1辺が ${M(a.s)} cm の正四面体 $ABCD$ がある。頂点 $A$ から、辺 $BC$ を通って頂点 $D$ まで、表面に糸をかける。いちばん短い糸の長さを求めよう。` },
      start: 'いちばん短い糸の長さを求める',
      pic: first,
      solve() {
        const b = steps();
        b.start(ctr(`AB=BC=CD=${a.s}`), { label: '問題の図', goal: 'いちばん短い糸の長さを求める', desc: '#e{赤い糸} は、面 $ABC$ と面 $BCD$ の上を通っている', fig: first() });
        const nl: Look = { labs: { AB: a.s, BD: a.s } };
        openAndPull(b, { net, from: l0, to: nl, what: '糸が通る、面 $ABC$ と面 $BCD$ を開く', ends: 'AD', ok: '糸が通る2つの面を、開いて平らにする', ng: [['辺 $AD$ の長さを答える', '糸は、辺 $BC$ を通るよ。辺 $AD$ にそってはいないね'], OPEN_NG[0]] });
        const f = new Fig(net(1, 1), nl);
        f.pane = { ...f.pane, p: { ...f.pane.p, M: [0.5, 0] } };
        const m = halfOf(a);
        f.set({ labs: { BM: { v: m.s, pen: 'a' }, BD: null } });
        const am = take(b, f, {
          legs: ['BM', 'AM'],
          hyp: 'AB',
          v: { BM: m, AB: a },
          goal: '糸の半分 $AM$ を辺にもつ、直角三角形を見つける',
          desc: `四角形 $ABDC$ はひし形。対角線は垂直に交わり、真ん中で2等分される。$BM=${m.s}$`,
          say: 'ひし形の対角線は垂直。$△ABM$ は、$∠M=90°$ の直角三角形',
          quiz: choose('開いた四角形 $ABDC$ は、どんな四角形？', 'ひし形', [['正方形', '$A$ の角は、正三角形の角。$90°$ かな'], ['長方形', '4つの角は、どれも直角かな']]),
          why: why('なぜ、対角線が垂直なの？', '4つの辺が、どれも正四面体の辺で、長さが等しい。**4つの辺が等しい四角形はひし形**。', [{ text: 'ひし形の対角線は、垂直に交わって、おたがいの真ん中で2等分する。だから $AM=DM$、$BM=CM$。' }, { lines: [ctr(`BM=[1/2]×${a.s}=${m.s}`)] }]),
        });
        const x = fin(`${am.s}×2`);
        b.add(eq('AD', `${am.s}×2=${x.s}`), { label: '2倍して、全体にする', goal: '$AD$ の長さを求める', desc: '$M$ は $AD$ の真ん中なので、$AD$ は $AM$ の2倍', fresh: true, fig: f.set({ labs: { AM: null, AD: { v: x.s, pen: 'e', hot: true } } }).solo(), quiz: chooseVal('糸の長さは、どれ？', M(x.s), [[M(am.s), 'それは、糸の半分の $AM$ の長さだよ'], [M(fin(`${a.s}×2`).s), '辺にそって2辺を進むより、糸は短くなるよ']]) });
        return fits(b.done({ answer: cm(x.s), check: `辺 $AB$ と $BD$ を進むと $${a.s}×2=${fin(`${a.s}×2`).s}$ cm。求めた長さは${about(N(x))} cm で、それより短い`, doneGoal: 'いちばん短い長さが求まった！' }));
      },
    };
  },
};

export const ROPES: Part1[] = [rope, ropem, ropet, ropec, cone2, ropeh];
