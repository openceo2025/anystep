/* 移動のきまりを使って、長さや角を求める（rel）。線対称・点対称な図形を、移動の見方で見る（symfig）。 */
import type { Rat } from '../../core/rational.ts';
import { qdiv, qmul, Q } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { centroid, dirOf, foot, lerpP, polar, rot, sub, type P2 } from '../../figure/geom.ts';
import { poly, seg, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { nMx, qnum } from '../../math/num.ts';
import { Sheet, edges, foldOver, moving, pr, shape, slideBy, spot, square, turnBy, tw, type Nm, type Seg2, type Sub, type Tw } from './base.ts';

type RK = 's1' | 's2' | 'f1' | 'f2' | 't1' | 't2' | 't3';
const RKS: Record<RK, { t: string; give: string; want: string; unit: 'cm' | '°'; mv: string }> = {
  s1: { t: '平行移動：AA′ から BB′', give: 'AA′', want: 'BB′', unit: 'cm', mv: '平行移動' },
  s2: { t: '平行移動：AB から A′B′', give: 'AB', want: 'A′B′', unit: 'cm', mv: '平行移動' },
  f1: { t: '対称移動：AM から AA′', give: 'AM', want: 'AA′', unit: 'cm', mv: '対称移動' },
  f2: { t: '対称移動：AA′ から AM', give: 'AA′', want: 'AM', unit: 'cm', mv: '対称移動' },
  t1: { t: '回転移動：OA から OA′', give: 'OA', want: 'OA′', unit: 'cm', mv: '回転移動' },
  t2: { t: '回転移動：∠AOA′ から ∠BOB′', give: '∠AOA′', want: '∠BOB′', unit: '°', mv: '回転移動' },
  t3: { t: '点対称移動：OA から AA′', give: 'OA', want: 'AA′', unit: 'cm', mv: '点対称移動' },
};
const RKK = ['s1', 's2', 'f1', 'f2', 't1', 't2', 't3'] as const;
interface RelP {
  k: RK;
  v: Rat;
}
const T0: P2[] = [[1, 3.4], [0, 0], [2.7, 0.8]];
const N3 = ['A', 'B', 'C'],
  M3 = N3.map((n) => pr(n));
const u = (p: RelP, q: Rat): string => (RKS[p.k].unit === '°' ? `${nMx(q, true)}°` : `${nMx(q, true)}'cm'`);
/** 長さの問題か、角の問題か */
const W = (p: RelP): string => (RKS[p.k].unit === '°' ? '角' : '長さ');
const ansOf = (p: RelP): Rat => (p.k === 'f1' || p.k === 't3' ? qmul(p.v, Q(2)) : p.k === 'f2' ? qdiv(p.v, Q(2)) : p.v);

interface RK2 {
  sh: Sheet;
  im: P2[];
  path: (p: P2, t: number) => P2;
  o: P2;
  ax: Seg2;
  M: P2;
}
function rkit(p: RelP): RK2 {
  const ps = T0;
  const c = p.k[0];
  const o: P2 = p.k === 't3' ? [4.6, 1.3] : [4, -0.9];
  const deg = p.k === 't2' ? -Math.min(180, Math.max(20, qnum(p.v))) : p.k === 't3' ? -180 : -80;
  const a0: P2 = [4.6, 1.4],
    a1: P2 = [5.1, 4.2];
  const path = c === 's' ? slideBy([6.2, 1]) : c === 'f' ? foldOver(a0, a1, centroid(ps)) : turnBy(o, deg);
  const im = ps.map((q) => path(q, 1));
  const sh = new Sheet([...ps, ...im, ...(c === 't' ? [o, ...[0.25, 0.5, 0.75].flatMap((t) => ps.map((q) => path(q, t)))] : [])], { grid: false, minH: 6, minW: 11, margin: 0.7 });
  const ax = sh.line(a0, sub(a1, a0));
  const M = foot(ps[0], a0, a1);
  const g = centroid(ps),
    gi = centroid(im);
  const con: Seg2[] = c === 't' ? ps.flatMap((q, i): Seg2[] => (i < 2 ? [[o, q], [o, im[i]]] : [])) : ps.map((q, i) => [q, im[i]] as const);
  sh.place(
    [...ps.map((q, i): Nm => ({ id: N3[i], p: q, v: N3[i], from: g })), ...im.map((q, i): Nm => ({ id: M3[i], p: q, v: M3[i], from: gi })), ...(c === 't' ? [{ id: 'O', p: o, v: 'O', from: [o[0], o[1] + 3] as P2, gap: 3 }] : []), ...(c === 'f' ? [{ id: 'M', p: M, v: 'M' }, { id: 'l', p: ax[1], v: 'ℓ', from: ax[0] }] : [])],
    [...edges(ps), ...edges(im), ...con, ...(c === 'f' ? [ax] : [])],
  );
  return { sh, im, path, o, ax, M };
}
function relFig(p: RelP, st: number): Scene {
  const K = rkit(p),
    ps = T0,
    { sh, im, o, M } = K,
    r = RKS[p.k],
    c = p.k[0];
  const lab = (want: boolean): string => (want ? (st >= 3 ? u(p, ansOf(p)) : '"？"') : u(p, p.v));
  const els: El[] = [shape('org', ps, 'a'), shape('img', im, 'e'), ...sh.labs(N3, { pen: 'a' }), ...sh.labs(M3, { pen: 'e' })];
  const ln = (id: string, a: P2, b: P2, v: string, q: boolean, tick = 0): El[] => {
    const d = sub(b, a),
      l = Math.hypot(d[0], d[1]) || 1,
      n: P2 = [d[1] / l, d[0] / l];
    const at = (k: number, s = 0): P2 => [n[0] * k + (d[0] / l) * s, n[1] * k - (d[1] / l) * s];
    return [seg(id, a, b, { pen: q ? 'd' : 'c', w: 2.8, ...(tick ? { tick } : {}) }), sh.tag(`${id}t`, lerpP(a, b, 0.5), v, [at(15), at(-15), at(24), at(-24), at(18, 24), at(-18, -24), at(30), at(-30)], { pen: q ? 'd' : 'c', avoid: [[a, b], ...edges(ps), ...edges(im)] })];
  };
  if (p.k === 's1') els.push(...ln('g', ps[0], im[0], lab(false), false, st > 0 ? 1 : 0), ...ln('w', ps[1], im[1], lab(true), true, st > 0 ? 1 : 0));
  if (p.k === 's2') els.push(...ln('g', ps[0], ps[1], lab(false), false, st > 0 ? 1 : 0), ...ln('w', im[0], im[1], lab(true), true, st > 0 ? 1 : 0));
  if (c === 'f') {
    els.push(seg('ax', ...K.ax, { pen: 'b', w: 2.6 }), sh.lab('l', { pen: 'b' }), spot('sM', M, 'b'), sh.lab('M', { pen: 'b' }));
    if (p.k === 'f1') els.push(...ln('g', ps[0], M, lab(false), false, st > 0 ? 1 : 0), ...(st > 0 ? ln('w', M, im[0], u(p, p.v), false, 1) : [seg('w', M, im[0], { pen: 'd', w: 2.8 })]));
    else els.push(...(st >= 1 ? [...ln('g', ps[0], M, st >= 3 ? u(p, ansOf(p)) : '"？"', true, 1), seg('w', M, im[0], { pen: 'd', w: 2.8, tick: 1 })] : [seg('g', ps[0], M, { pen: 'c', w: 2.8 }), seg('w', M, im[0], { pen: 'c', w: 2.8 })]));
    if (st > 0) els.push(square('qM', ps[0], M, K.ax[1]));
  }
  if (c === 't') {
    els.push(spot('sO', o, 'b', { r: 5.5 }), sh.lab('O', { pen: 'b' }));
    if (p.k === 't1') els.push(...ln('g', o, ps[0], lab(false), false, st > 0 ? 1 : 0), ...ln('w', o, im[0], lab(true), true, st > 0 ? 1 : 0));
    if (p.k === 't3') els.push(...ln('g', o, ps[0], lab(false), false, st > 0 ? 1 : 0), ...(st > 0 ? ln('w', o, im[0], u(p, p.v), false, 1) : [seg('w', o, im[0], { pen: 'd', w: 2.8 })]));
    if (p.k === 't2') {
      const mk = (id: string, q: P2, z: P2, rr: number, v: string, pen: 'c' | 'd'): El[] => {
        const e = dirOf(o, z);
        let a = dirOf(o, q);
        if (a < e) a += 360;
        const m = (a + e) / 2;
        const at = (d: number, x: number): P2 => {
          const w = polar([0, 0], d, m + x);
          return [w[0], -w[1]];
        };
        return [seg(`${id}1`, o, q, { pen, w: 2 }), seg(`${id}2`, o, z, { pen, w: 2 }), { k: 'ang', id: `${id}a`, c: o, a0: e, a1: a, r: rr, pen, w: 2.4 }, sh.tag(`${id}t`, o, v, [at(rr + 17, 0), at(rr + 20, 12), at(rr + 20, -12), at(rr + 30, 0), at(rr + 30, 20), at(rr + 30, -20)], { pen })];
      };
      els.push(...mk('g', ps[0], im[0], st > 0 ? 34 : 26, lab(false), 'c'));
      if (st > 0) els.push(...mk('w', ps[1], im[1], 74, lab(true), 'd'));
      else els.push(seg('w1', o, ps[1], { pen: 'd', w: 2 }), seg('w2', o, im[1], { pen: 'd', w: 2 }));
    }
  }
  return sh.scene(els, `${r.mv}した図。${r.give.replace(/[∠]/, '角 ')} が分かっている`);
}
const relTw = (p: RelP): Tw => {
  const K = rkit(p);
  const base: El[] = [shape('org', T0, 'a'), ...K.sh.labs(N3, { pen: 'a' }), ...(p.k[0] === 'f' ? [seg('ax', ...K.ax, { pen: 'b', w: 2.6 })] : []), ...(p.k[0] === 't' ? [spot('sO', K.o, 'b', { r: 5.5 }), K.sh.lab('O', { pen: 'b' })] : [])];
  return moving(K.sh, base, T0, K.path, N3, M3, `${RKS[p.k].mv}のようす`);
};
const RULE: Record<RK, { ok: string; ng: [string, string][]; why: () => Why; line: string }> = {
  s1: { ok: '対応する点を結ぶ線分は、長さが等しい', ng: [['対応する点を結ぶ線分は、長さがちがう', 'どの点も、同じだけ動いたよ'], ['対応する点を結ぶ線分は、1点で交わる', 'どの点も、同じ向きに動いたよ']], line: 'AA′=BB′', why: () => why('どの点も、同じ長さだけ動くの？', '平行移動は、**形を変えずに**ずらす移動。1つの点だけ多く動くと、形がくずれてしまう。', [{ play: playOf({ k: 's1', v: Q(5) }), note: '$A$ も $B$ も $C$ も、同じ向きに、同じだけ動く' }]) },
  s2: { ok: '移動しても、辺の長さは変わらない', ng: [['移動すると、辺の長さが変わる', '形も大きさも変えずに、動かすだけだよ'], ['移動した長さが、辺の長さになる', '動いた長さと、辺の長さは、別のものだよ']], line: 'AB=A′B′', why: () => why('なぜ、辺の長さは変わらないの？', '移動は、紙を切りぬいて**動かすのと同じ**。のびたり、ちぢんだりしない。', [{ play: playOf({ k: 's2', v: Q(5) }), note: '同じ図形が、場所を変えただけ' }]) },
  f1: { ok: '軸は、線分 $AA′$ の真ん中を通る', ng: [['軸は、線分 $AA′$ と平行', '軸は、$AA′$ と交わっているよ'], ['軸は、$A$ より $A′$ に近い', '折ると、$A$ と $A′$ は重なるよ']], line: 'AM=A′M', why: () => whyMid('f1') },
  f2: { ok: '軸は、線分 $AA′$ の真ん中を通る', ng: [['軸は、線分 $AA′$ と平行', '軸は、$AA′$ と交わっているよ'], ['軸は、$A$ より $A′$ に近い', '折ると、$A$ と $A′$ は重なるよ']], line: 'AM=A′M', why: () => whyMid('f2') },
  t1: { ok: '対応する点は、中心からのきょりが等しい', ng: [['回すと、中心から遠くなる', '時計のはりは、回っても長さが同じだよ'], ['回した角の分だけ、長くなる', '角と長さは、別のものだよ']], line: 'OA=OA′', why: () => why('なぜ、中心からのきょりが同じなの？', '線分 $OA$ を**時計のはり**だと思うと、回っても、はりの長さは変わらない。', [{ play: playOf({ k: 't1', v: Q(5) }), note: '$A$ は、$O$ を中心とする円の上を動く' }]) },
  t2: { ok: '中心と結んでできる角は、どれも等しい', ng: [['中心から遠い点ほど、角が大きい', '遠い点は、動く**道のり**が長い。回る**角**は、どうかな'], ['角は、点によってばらばら', '図形全体が、いっしょに回っているよ']], line: '∠AOA′=∠BOB′', why: () => why('なぜ、どの点も同じ角だけ回るの？', '図形は、形をくずさずに**全体がいっしょに**回る。1つの頂点だけ多く回ることはない。', [{ play: playOf({ k: 't2', v: Q(80) }), note: '$O$ と結んだ線が、ぜんぶ同じ角だけ回る' }], '中心から遠い点は、動く道のりは長い。でも、回る角は同じ。') },
  t3: { ok: '中心 $O$ は、線分 $AA′$ の真ん中にある', ng: [['中心 $O$ は、線分 $AA′$ の外にある', '$180°$ 回すと、反対がわへまっすぐのびるよ'], ['$OA′$ は $OA$ の2倍', '回しても、中心からのきょりは変わらないよ']], line: 'OA=OA′', why: () => why('なぜ、中心が真ん中になるの？', '$180°$ 回すと、$A, O, A′$ は**一直線**。中心からのきょりは同じだから、$O$ は真ん中。', [{ play: playOf({ k: 't3', v: Q(5) }), note: '$OA$ が半回転して、反対がわへまっすぐのびる' }]) },
};
function playOf(p: RelP): Scene[] {
  const t = relTw(p);
  return [0, 0.35, 0.7, 1].map((x) => {
    const s = t(x);
    /* 動く写しの名前は、もとの名前に重なるので、なぜ？の図では省く */
    return { ...s, els: s.els.filter((e) => !(e.k === 'txt' && e.id.startsWith('m'))) };
  });
}
const whyMid = (k: 'f1' | 'f2'): Why => why('なぜ、軸が真ん中を通るの？', '軸で折ると、$A$ は $A′$ に**ぴったり重なる**。だから、軸までのきょりは、両がわで等しい。', [{ play: playOf({ k, v: Q(5) }), note: '折り目から同じ長さの所に、点がうつる' }], '「軸までのきょり」と「点と点の間の長さ」を、まちがえないように。');

const rel: Sub<RelP> = {
  kind: {
    k: 'rel',
    name: 'きまりで長さと角',
    group: '1回の移動',
    sub: 'AA′ や ∠AOA′ を求める',
    form: '{a}\n分かっている長さ（角度）は {0}',
    f: [{ name: '分かっている長さ（角度）', ops: '.', size: 's' }],
    o: [{ name: '求めるもの', items: RKK.map((v) => ({ v, t: RKS[v].t })) }],
    ex: [vals('rel', [4], ['f1']), vals('rel', [7], ['s1']), vals('rel', [70], ['t2']), vals('rel', [12], ['f2']), vals('rel', [5], ['t3'])],
    note: '長さは cm、角度は ° で考える',
  },
  read: (v) => {
    const k = rOpt(v, 0, RKK),
      q = rNum(v.f[0] ?? [], RKS[k].unit === '°' ? '分かっている角度' : '分かっている長さ', { min: 0, max: 999, noFrac: true });
    if (q.n <= 0) throw new UserError(`${RKS[k].unit === '°' ? '角度' : '長さ'}は、0 より大きい数にしてください`);
    if (k === 't2' && (qnum(q) < 20 || qnum(q) > 180)) throw new UserError('角度は、20° から 180° までにしてください（図が重なって見えなくなるため）');
    return { k, v: q };
  },
  fig: (p) => relFig(p, 0),
  text: (p) => `${RKS[p.k].mv}：${RKS[p.k].give}＝${nMx(p.v, true)}${RKS[p.k].unit} のとき ${RKS[p.k].want}`.replace(/＝(.*?)(cm|°)/, 'が$1$2'),
  ask: (p) => {
    const r = RKS[p.k];
    const mv = { s: '$△ABC$ を**平行移動**すると、$△A′B′C′$ になった。', f: '$△ABC$ を、直線 #b{$ℓ$} を軸として**対称移動**すると、$△A′B′C′$ になった。$AA′$ と $ℓ$ の交点を $M$ とする。', t: p.k === 't3' ? '$△ABC$ を、#b{点 $O$} を中心に**点対称移動**すると、$△A′B′C′$ になった。' : '$△ABC$ を、#b{点 $O$} を中心に**回転移動**すると、$△A′B′C′$ になった。' }[p.k[0] as 's'];
    return { text: `${mv}$${r.give}=${u(p, p.v)}$ のとき、$${r.want}$ ${r.unit === '°' ? 'は何度？' : 'は何 cm？'}` };
  },
  start: (p) => `図の${W(p)}を求める`,
  solve(p) {
    const b = steps(),
      r = RKS[p.k],
      R = RULE[p.k],
      g = u(p, p.v),
      A = ansOf(p),
      a = u(p, A);
    b.start([ctr(`${r.give}=#c{${g}}`)], { label: '問題の図', desc: `分かっているのは $${r.give}$。求めるのは #d{$${r.want}$}。`, goal: `${r.mv}のきまりを思い出す`, fig: relFig(p, 0) });
    b.add([ctr(R.line)], {
      label: `${r.mv}のきまり`,
      goal: `分かっている${W(p)}と、求める${W(p)}をつなぐ`,
      desc: `${R.ok}。だから、$${R.line}$。`,
      fig: relFig(p, 1),
      ...tw(relTw(p), 1900),
      quiz: choose(`${r.mv}のきまりは、どれ？`, R.ok, R.ng),
      why: R.why(),
    });
    const dbl = p.k === 'f1' || p.k === 't3',
      h = p.k === 'f2';
    const bad: [Rat, string][] = dbl ? [[p.v, `それは、$${r.give}$ の長さ。$${r.want}$ は、その両がわだよ`], [qdiv(p.v, Q(2)), '半分にするのではなく、両がわを合わせよう'], [qmul(p.v, Q(3)), '同じ長さが、いくつ分あるかな']] : h ? [[p.v, `それは、$AA′$ ぜんぶの長さだよ`], [qmul(p.v, Q(2)), '$AM$ は、$AA′$ の一部だよ'], [qdiv(p.v, Q(4)), '$M$ は、$AA′$ のどこにあるかな']] : [[qmul(p.v, Q(2)), '2倍にはならないよ。きまりを、もう一度見よう'], [qdiv(p.v, Q(2)), '半分にはならないよ。きまりを、もう一度見よう']];
    const q = chooseVal(`$${r.want}$ は、いくつ？`, `$${a}$`, bad.filter(([x]) => p.k !== 't2' || qnum(x) <= 360).map(([x, w]) => [`$${u(p, x)}$`, w] as [string, string]));
    if (dbl || h) {
      const S = p.k === 't3' ? '"OA"+"OA′"' : '"AM"+"A′M"';
      b.group({ label: '長さを計算する', goal: 'きまりを使って、長さを求める', desc: dbl ? `同じ長さが2つ分で、$${a}$。` : `ぜんぶの長さの半分で、$${a}$。`, quiz: q });
      if (dbl) {
        b.step([eq('AA′', S.replace(/"/g, ''))], { label: '2つに分けて見る', desc: `$AA′$ は、同じ長さの線分を2つつないだもの。`, fig: relFig(p, 2) });
        b.step([eq('AA′', `${nMx(p.v, true)}×2`)], { label: '同じ長さが2つ分', desc: `$${nMx(p.v, true)}'cm'$ が2つ分だから、2倍する。`, fig: relFig(p, 2), why: why('たすのと、2倍は同じ？', '同じ数を2回たすことは、2倍することと同じ。', [{ lines: [calc0(`${nMx(p.v, true)}+${nMx(p.v, true)}`), calc(`${nMx(p.v, true)}×2`), calc(nMx(A, true))] }]) });
        b.step([eq('AA′', a)], { label: '計算する', desc: `$${nMx(p.v, true)}×2=${nMx(A, true)}$。`, fig: relFig(p, 3) });
      } else {
        b.step([eq('AM', `${nMx(p.v, true)}÷2`)], { label: '半分にする', desc: '$M$ は $AA′$ の真ん中。だから、$AM$ は $AA′$ の半分。', fig: relFig(p, 2) });
        b.step([eq('AM', a)], { label: '計算する', desc: `$${nMx(p.v, true)}÷2=${nMx(A, true)}$。これは、点 $A$ と軸 $ℓ$ とのきょりでもある。`, fig: relFig(p, 3) });
      }
    } else b.add([eq(r.want, a)], { label: `${W(p)}を答える`, goal: `きまりを使って、${W(p)}を求める`, desc: `$${r.want}$ は、$${r.give}$ と等しいから、$${a}$。`, fig: relFig(p, 3), quiz: q });
    return b.done({ answer: `$${r.want}=${a}$`, check: dbl ? `$${r.want}$ の半分は $${nMx(A, true)}÷2=${nMx(p.v, true)}$。$${r.give}$ と合っている。` : h ? `$${nMx(A, true)}×2=${nMx(p.v, true)}$ で、もとの $AA′$ にもどる。` : `図で見くらべても、$${r.give}$ と $${r.want}$ は同じ大きさになっている。`, doneGoal: `${W(p)}が求められた！` });
  },
  make: (t, lv) => {
    const k = t.pick<RK>(lv === 2 ? ['s1', 's2', 'f1', 'f1', 'f2', 'f2'] : ['t1', 't2', 't2', 't3', 't3']);
    return vals('rel', [k === 't2' ? t.ri(5, 17) * 10 : k === 'f2' ? t.ri(3, 9) * 2 : t.ri(3, 12)], [k]);
  },
};

/* ================ 線対称・点対称な図形 ================ */

interface SF {
  t: string;
  ps: P2[];
  /** 対称の軸（中心を通る直線の向き。度）。軸ごとの説明 */
  ax: number[];
  c: P2;
  pt: boolean;
  /** 軸の場所のことば */
  where: string;
  /** 軸に見えるけれど、軸ではない線（向き） */
  trap?: number;
  cw?: string;
}
const reg = (n: number, r = 3): P2[] => Array.from({ length: n }, (_, i) => polar([0, 0], r, 90 + (360 * i) / n));
const regAx = (n: number): number[] => Array.from({ length: n }, (_, i) => 90 + (180 * i) / n);
const SFS: Record<string, SF> = {
  iso: { t: '二等辺三角形', ps: [[0, 3.2], [-1.8, -1.6], [1.8, -1.6]], ax: [90], c: [0, 0], pt: false, where: '頂点と、底辺の真ん中を通る直線' },
  equi: { t: '正三角形', ps: reg(3), ax: regAx(3), c: [0, 0], pt: false, where: '頂点と、向かい合う辺の真ん中を通る直線' },
  para: { t: '平行四辺形', ps: [[-2, 1.7], [-4, -1.7], [2, -1.7], [4, 1.7]], ax: [], c: [0, 0], pt: true, where: '', trap: 23.03, cw: '対角線の交わる点' },
  rhom: { t: 'ひし形', ps: [[0, 2.3], [-3.8, 0], [0, -2.3], [3.8, 0]], ax: [90, 0], c: [0, 0], pt: true, where: '2本の対角線', cw: '対角線の交わる点' },
  rect: { t: '長方形', ps: [[-3.6, 2], [-3.6, -2], [3.6, -2], [3.6, 2]], ax: [90, 0], c: [0, 0], pt: true, where: '向かい合う辺の真ん中どうしを通る直線', cw: '対角線の交わる点' },
  sq: { t: '正方形', ps: [[-2.3, 2.3], [-2.3, -2.3], [2.3, -2.3], [2.3, 2.3]], ax: [90, 135, 0, 45], c: [0, 0], pt: true, where: '2本の対角線と、向かい合う辺の真ん中どうしを通る2本', cw: '対角線の交わる点' },
  trap: { t: '台形（左右の辺が同じ長さ）', ps: [[-1.7, 1.7], [-3.6, -1.7], [3.6, -1.7], [1.7, 1.7]], ax: [90], c: [0, 0], pt: false, where: '平行な2つの辺の、真ん中どうしを通る直線' },
  g5: { t: '正五角形', ps: reg(5), ax: regAx(5), c: [0, 0], pt: false, where: '頂点と、向かい合う辺の真ん中を通る直線' },
  g6: { t: '正六角形', ps: reg(6), ax: regAx(6), c: [0, 0], pt: true, where: '向かい合う頂点を通る3本と、向かい合う辺の真ん中を通る3本', cw: '向かい合う頂点を結ぶ対角線の交わる点' },
  g8: { t: '正八角形', ps: reg(8).map((p) => rot(p, 22.5)), ax: regAx(8).map((a) => a + 22.5), c: [0, 0], pt: true, where: '向かい合う頂点を通る4本と、向かい合う辺の真ん中を通る4本', cw: '向かい合う頂点を結ぶ対角線の交わる点' },
};
type SK = keyof typeof SFS;
const SKK = Object.keys(SFS);
interface SymP {
  k: SK;
}
const sName = (F: SF): string => F.t.replace(/（.*/, '');
function symFig(p: SymP, o: { axes?: number; mv?: P2[]; cen?: boolean; trap?: boolean; dim?: boolean } = {}): Scene {
  const F = SFS[p.k];
  const sh = new Sheet([[-5, -3.3], [5, 3.3]], { margin: 0.2, grid: false });
  const L = (a: number): Seg2 => [polar(F.c, 3.5 + (Math.abs(Math.cos((a * Math.PI) / 180)) > 0.9 ? 0.9 : 0), a), polar(F.c, 3.5 + (Math.abs(Math.cos((a * Math.PI) / 180)) > 0.9 ? 0.9 : 0), a + 180)];
  return sh.scene(
    [
      shape('org', F.ps, 'a', { ...(o.mv ? { fill: 0.12 } : {}) }),
      ...(o.mv ? [poly('mv', o.mv, { pen: 'e', fill: 0.18, w: 2.4 })] : []),
      ...F.ax.slice(0, o.axes ?? 0).map((a, i) => seg(`x${i}`, ...L(a), { pen: 'b', w: 2.2 })),
      ...(o.trap && F.trap !== undefined ? [seg('tr', ...L(F.trap), { pen: 'b', w: 2.2, dash: true })] : []),
      ...(o.cen ? [spot('c', F.c, 'b', { r: 5.5 })] : []),
    ],
    `${F.t}の図${o.axes ? `と、対称の軸 ${o.axes}本` : ''}`,
  );
}
const symfig: Sub<SymP> = {
  kind: {
    k: 'symfig',
    name: '線対称・点対称',
    group: '1回の移動',
    sub: '折る・180°回すと重なる',
    form: '{a}は、線対称？ 点対称？',
    f: [],
    o: [{ name: '図形', items: SKK.map((v) => ({ v, t: SFS[v].t })) }],
    ex: [vals('symfig', [], ['para']), vals('symfig', [], ['rhom']), vals('symfig', [], ['equi']), vals('symfig', [], ['g6'])],
  },
  read: (v) => ({ k: rOpt(v, 0, SKK) }),
  fig: (p) => symFig(p),
  text: (p) => `${sName(SFS[p.k])}は、線対称か、点対称か`,
  ask: (p) => ({ text: `**${SFS[p.k].t}**は、線対称な図形？ 点対称な図形？ 線対称なら、対称の軸は何本あるかも答えよう。` }),
  start: () => '折る・回すと、重なるかどうかを調べる',
  solve(p) {
    const F = SFS[p.k],
      n = sName(F),
      k = F.ax.length,
      b = steps();
    b.start([], { label: '問題の図形', desc: `**折って**ぴったり重なれば線対称、**$180°$ 回して**ぴったり重なれば点対称。${n}を、実際に動かしてみよう。`, goal: '折ると重なるかを調べる', fig: symFig(p) });
    const a = k ? F.ax[0] : F.trap!,
      q0 = polar(F.c, 1, a),
      P = foldOver(F.c, q0),
      last = F.ps.map((q) => P(q, 1));
    const foldT: Tw = (t) => symFig(p, { mv: F.ps.map((q) => P(q, t)), axes: k ? 1 : 0, trap: !k });
    const nT = (x: number): string => (x === 0 ? '1本も無い' : `$${x}$本`);
    b.group({
      label: '折ってみる',
      goal: '線対称な図形かどうかを調べる',
      desc: k ? `折ると重なる直線が、${nT(k)}ある。だから、${n}は**線対称**。軸は、${F.where}。` : `どこで折っても、ぴったり重ならない。${n}は、線対称ではない。`,
      quiz: choose(`${n}に、折ると重なる直線（対称の軸）は、何本ある？`, nT(k), [
        k !== 0 ? null : ['$2$本', '対角線で折ると、角がはみ出すよ。紙を折るつもりで考えよう'],
        k !== 0 ? null : ['$1$本', '折ったとき、頂点が頂点に重なるかを見よう'],
        p.k === 'rect' ? ['$4$本', '長方形を対角線で折ると、重ならないよ'] : null,
        p.k === 'rhom' ? ['$4$本', 'ひし形は、辺の真ん中どうしを通る線で折ると、重ならないよ'] : null,
        p.k === 'sq' ? ['$2$本', '対角線のほかにも、ないかな'] : null,
        k > 4 ? [`$${k / (k % 2 ? 1 : 2) === k ? k - 1 : k / 2}$本`, '頂点を通る直線と、辺の真ん中を通る直線の、両方を数えよう'] : null,
        k === 1 || k === 3 ? [nT(k === 1 ? 2 : 1), k === 1 ? '左右と上下、どちらで折っても重なるかな' : 'どの頂点からも、軸が引けるよ'] : null,
        k > 0 && k !== 3 ? [k === 1 ? '$3$本' : k === 2 ? '$1$本' : nT(k * 2), 'ほかの向きでも折ってみて、数えなおそう'] : null,
        ['1本も無い', '真ん中で折ってみると、どうなるかな'],
      ]),
    });
    b.step([say(k ? '折ると、ぴったり重なる' : '対角線で折っても、重ならない')], { label: k ? '1本の直線で折る' : '対角線で折る', desc: k ? 'だいだいの線を折り目にして折ると、もとの図形にぴったり重なる。' : '対角線を折り目にして折ると、頂点がはみ出してしまう。ほかの線でも、同じように重ならない。', fig: symFig(p, { mv: last, axes: k ? 1 : 0, trap: !k }), ...tw(foldT, 2200),
      why: k ? why('対称の軸って、何のこと？', '**折り目にすると、図形の両がわがぴったり重なる直線**のこと。軸で対称移動すると、自分自身に重なる。', [{ play: [0, 0.3, 0.6, 1].map(foldT), note: '軸で折ると、反対がわの半分に重なる' }]) : why('平行四辺形は、なぜ線対称ではないの？', '対角線で分けた2つの三角形は、同じ形。でも、**折る**と重ならない。**回す**と重なる。', [{ play: [0, 0.3, 0.6, 1].map(foldT), note: '折ると、頂点がはみ出す' }, { play: [0, 0.35, 0.7, 1].map((t) => symFig(p, { mv: F.ps.map((q) => rot(q, 180 * t)), cen: true })), note: '$180°$ 回すと、ぴったり重なる' }], '「半分に分けられる」ことと、「折って重なる」ことは、ちがう。') });
    if (k > 1) b.step([say(`対称の軸は ${nT(k)}`)], { label: '軸をぜんぶ見つける', desc: `軸は、${F.where}。合わせて ${nT(k)}。`, fig: symFig(p, { axes: k }) });
    const turnT: Tw = (t) => symFig(p, { mv: F.ps.map((q) => rot(q, 180 * t, F.c)), cen: true });
    b.add([say(F.pt ? '180° 回すと、ぴったり重なる' : '180° 回すと、重ならない')], {
      label: '180° 回してみる',
      goal: '点対称な図形かどうかを調べる',
      desc: F.pt ? `$180°$ 回すと、もとの図形に重なる。だから、**点対称**。回した中心の点が **対称の中心**（${F.cw}）。` : `$180°$ 回すと、上下が逆さまになって、重ならない。${n}は、点対称ではない。`,
      fig: symFig(p, { mv: F.ps.map((q) => rot(q, 180, F.c)), cen: true }),
      ...tw(turnT, 2300),
      quiz: choose(`${n}を、真ん中の点のまわりに $180°$ 回すと？`, F.pt ? 'ぴったり重なる' : '重ならない', [[F.pt ? '重ならない' : 'ぴったり重なる', '紙を逆さまにしたときの形を、思いうかべよう']]),
      why: why('折るのと、180° 回すのは、ちがうの？', '折ると**裏返し**になる。$180°$ 回すと、裏返しにはならずに**逆さま**になる。', [{ play: [0, 0.5, 1].map(foldT), note: '折る（対称移動）' }, { play: [0, 0.35, 0.7, 1].map(turnT), note: '$180°$ 回す（点対称移動）' }]),
    });
    return b.done({
      answer: k ? (F.pt ? `線対称（軸は ${nT(k)}）で、点対称でもある` : `線対称（軸は ${nT(k)}）。点対称ではない`) : '線対称ではない。点対称な図形',
      check: p.k.startsWith('g') || p.k === 'equi' || p.k === 'sq' ? `正多角形の軸の数は、辺の数と同じ（$${F.ps.length}$）。点対称になるのは、辺の数が偶数のときだけ。` : F.pt ? '対角線の交わる点から、向かい合う頂点までの長さは等しい。だから、その点を中心に $180°$ 回すと重なる。' : `図を逆さまにすると、${p.k === 'iso' ? 'とがった頂点が、下に来る' : '短い辺が、下に来る'}。もとの図とは、重ならない。`,
      doneGoal: '折る・回すで、たしかめられた！',
    });
  },
  make: (t, lv) => vals('symfig', [], [t.pick(lv === 2 ? ['iso', 'para', 'rhom', 'rect', 'trap', 'equi'] : ['equi', 'sq', 'g5', 'g6', 'para', 'g8'])]),
};
export const RELS = { rel, symfig };
