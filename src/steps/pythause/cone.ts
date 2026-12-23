/* 円錐：半径・母線・高さのうち2つから、展開図のおうぎ形から、投影図から。 */
import { choose, steps, why } from '../../kit/build.ts';
import { coneEls, openCone, pyramid, solidEls, type Cam } from '../../figure/solid.ts';
import { arc, circ, poly, seg } from '../../figure/scene.ts';
import { askTri, calcG, chooseVal, cm, cm2, cm3, ctr, eq, fin, fits, legOf, M, N, nMx, piS, powMx, Q, rLen, ratOf, shape, sqOf, T, take, UserError, vals, type Builder, type Job, type Len, type Part1, type Scene } from './base.ts';
import { Fig, planePane, RAD, solidPane, type El, type Look, type P2, type Pane } from './fig.ts';
import { F1, halfOf, volume as pyrVolume } from './pyr.ts';
import { whyAngle, whyPerp, whyThird } from './whys.ts';
import { rInt } from '../../kit/vals.ts';

const CAM0: Cam = { yaw: 0, pitch: 20 };
export function conePane(r: number, h: number): Pane {
  const [x, z] = shape(2 * r, h);
  const q = x / 2;
  const e = q * Math.sin(20 * RAD);
  return solidPane({ O: [0, 0, z], H: [0, 0, 0], A: [q, 0, 0] }, CAM0, coneEls('s', q, z, { cam: CAM0, fill: 0.06 }), '円錐の見取図（O は頂点、H は底面の中心、A は底面のふちの点）', [[-q, 0], [0, -e]]);
}
const coneFig = (r: number, h: number, look: Look): Fig => new Fig(conePane(r, h), look);
/** 円錐を開いて、おうぎ形と円にする図 */
function coneNetScene(t: number, k: number): Scene {
  const n = openCone('n', k, 1, t);
  return new Fig(planePane('w', {}, t === 1 ? '円錐の展開図。おうぎ形が側面、円が底面' : '円錐を開いているところ', { body: n.els, ext: [[n.view.x0, n.view.y0], [n.view.x1, n.view.y1]] }), {}, { h: 176, mar: [6, 6, 6, 6] }).solo();
}
/** 高さ・母線・半径の三角形 */
const triO = (b: Builder, f: Fig, v: Record<string, Len>, un: string): Len =>
  take(b, f, {
    legs: ['AH', 'OH'],
    hyp: 'OA',
    v,
    goal: '半径・高さ・母線が辺になる、直角三角形を見つける',
    desc: '円錐を真ん中で切ると、半径・高さ・母線の直角三角形が見える',
    say: '$OH$ は底面に垂直。$△OHA$ は、$∠H=90°$ の直角三角形',
    why: whyPerp('OH', 'H', 'AH'),
    quiz: choose(
      '$△OHA$ の斜辺は、どれ？',
      '母線 $OA$',
      [
        ['高さ $OH$', '$OH$ は底面に垂直な辺。直角の向かいにある辺をさがそう'],
        ['半径 $AH$', '$AH$ は、直角をはさむ辺だよ。直角の向かいを見よう'],
      ],
      '直角の向かいの辺が斜辺',
    ),
    look: un === 'OH' ? { lines: { OH: { pen: 'c', w: 3 } } } : {},
  });
const baseLook = (hot: 'b' | 's' | 'v'): Look => (hot === 'v' ? { lines: { OH: { pen: 'c', w: 3.4, hot: true }, AH: { pen: 'a', w: 3.2 } } } : hot === 's' ? { lines: { OA: { pen: 'b', w: 3.6, hot: true } } } : { lines: { AH: { pen: 'a', w: 3.6, hot: true } } });
function coneV(b: Builder, f: Fig, r: Len, h: Len, l: Len | null): Len {
  return calcG(b, `[1/3]×${fin(powMx(r.s)).s}×${h.s}`, {
    label: '体積を求める',
    goal: '底面積と高さから、体積を求める',
    first: '錐の体積は $[1/3]×$底面積$×$高さ。底面積は $π×$半径の2乗',
    shown: `[1/3]×π×#a{${powMx(r.s)}}×#c{${h.s}}`,
    left: '\\V',
    pi: true,
    unit: "'cm'^3",
    q: '体積は、どれ？',
    ng: [
      [`${powMx(r.s)}×${h.s}`, '円柱の体積になっているよ。錐なら、もう1つかけるものがある'],
      l ? [`[1/3]×${powMx(r.s)}×${l.s}`, '母線は高さではないよ。底面に垂直な $OH$ を使おう'] : null,
      [`[1/3]×(2×${r.s})^2×${h.s}`, '底面積は、直径ではなく半径で計算しよう'],
    ],
    why: whyThird(),
    fig: f.solo(baseLook('v')),
  });
}
const checkV = (V: Len, r: Len, h: Len): string => `3倍すると $${piS(fin(`${V.s}×3`).s)}$。底面と高さが同じ円柱の体積 $π×${powMx(r.s)}×${h.s}=${piS(fin(`${powMx(r.s)}×${h.s}`).s)}$ と同じ！`;
const CW = { x: '残りの長さ', v: '体積', s: '表面積' } as const;
type G = 'rl' | 'dl' | 'rh' | 'lh';

const cone: Part1 = {
  kind: {
    k: 'cone',
    name: '円錐',
    group: '角錐・円錐',
    sub: '半径・母線・高さのうち2つから',
    form: '円錐の{a}が\n{0} cm と {1} cm のとき、{b}は？',
    f: [F1('1つめの長さ'), F1('2つめの長さ')],
    o: [
      { name: 'わかっている2つ', items: [{ v: 'rl', t: '半径と母線' }, { v: 'dl', t: '直径と母線' }, { v: 'rh', t: '半径と高さ' }, { v: 'lh', t: '母線と高さ' }] },
      { name: '求めるもの', items: [{ v: 'x', t: '残りの長さ' }, { v: 'v', t: '体積' }, { v: 's', t: '表面積' }] },
    ],
    ex: [vals('cone', [3, 5], ['rl', 'v']), vals('cone', [6, 8], ['rh', 's']), vals('cone', [8, 6], ['dl', 'v']), vals('cone', [9, 6], ['lh', 'x'])],
    note: '母線は、頂点から底面のふちまでの、まっすぐな線',
  },
  read(v): Job {
    const g = v.o[0] as G,
      w = v.o[1] as keyof typeof CW;
    const nm = { rl: ['半径', '母線'], dl: ['直径', '母線'], rh: ['半径', '高さ'], lh: ['母線', '高さ'] }[g];
    const x0 = rLen(v, 0, nm[0]),
      y0 = rLen(v, 1, nm[1]);
    const r = g === 'lh' ? null : g === 'dl' ? halfOf(x0) : x0;
    const l = g === 'lh' ? x0 : g === 'rh' ? null : y0;
    const h = g === 'lh' || g === 'rh' ? y0 : null;
    if (r && l && N(l) <= N(r) + 1e-9) throw new UserError(`母線は、底面の半径（${T(r)} cm）より長くなります。母線を、もっと長くしてください`);
    if (l && h && N(l) <= N(h) + 1e-9) throw new UserError('母線は、高さより長くなります。母線を、もっと長くしてください');
    const R0 = r ?? legOf(l!, h!),
      H0 = h ?? legOf(l!, r!);
    const un = !r ? 'AH' : !l ? 'OA' : 'OH';
    const ut = { AH: '底面の半径', OA: '母線の長さ', OH: '高さ' }[un];
    const wt = w === 'x' ? ut : CW[w];
    const mk = (): Fig => coneFig(N(R0), N(H0), { labs: { ...(r ? { AH: { v: r.s, pen: 'a' as const } } : {}), ...(l ? { OA: { v: l.s, pen: 'b' as const } } : {}), ...(h ? { OH: { v: h.s, pen: 'c' as const } } : {}) }, lines: { AH: { pen: 'a', w: 2.4 }, OH: { pen: 'c', w: 2.4, dash: !h }, OA: { pen: 'b', w: 2.6 } } });
    const given = `${g === 'dl' ? '底面の直径' : g === 'lh' ? '母線' : '底面の半径'}が ${M(x0.s)} cm、${nm[1]}が ${M(y0.s)} cm`;
    return {
      text: `${nm[0]}${T(x0)}・${nm[1]}${T(y0)}の円錐の${wt}`,
      ask: { text: `${given} の円錐がある。${wt}を求めよう。` },
      start: `円錐の${wt}を求める`,
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        const kn = [r && `#a{AH=${r.s}}`, h && `#c{OH=${h.s}}`, l && `#b{OA=${l.s}}`].filter(Boolean).join('," "');
        b.start(ctr(g === 'dl' ? `#a{AH=${x0.s}÷2=${r!.s}}," "#b{OA=${l!.s}}` : kn), {
          label: '問題の図',
          goal: `円錐の${wt}を求める`,
          desc: g === 'dl' ? `直径が ${M(x0.s)} cm なので、半径は、その半分の ${M(r!.s)} cm` : `$O$ は頂点、$H$ は底面の中心。${un === 'OH' ? '高さは、$O$ から底面に垂直に下ろした $OH$' : '#a{半径}・#c{高さ}・#b{母線} を見分けよう'}`,
          fig: f.solo(),
        });
        let [rr, hh, ll] = [r, h, l];
        if (w === 'x' || (w === 'v' && !(r && h)) || (w === 's' && !(r && l))) {
          const x = triO(b, f, { ...(r ? { AH: r } : {}), ...(h ? { OH: h } : {}), ...(l ? { OA: l } : {}) }, un);
          if (un === 'AH') rr = x;
          else if (un === 'OA') ll = x;
          else hh = x;
          if (w === 'x') {
            const A = rr!, B = hh!, C = ll!;
            return fits(b.done({ answer: cm(x.s), check: `いちばん長いのは母線。2乗をくらべると $${powMx(A.s)}+${powMx(B.s)}=${nMx(sqOf(C))}$ で、母線の2乗 $${powMx(C.s)}=${nMx(sqOf(C))}$ と同じ！`, doneGoal: `${ut}が求まった！` }));
          }
        }
        if (w === 'v') {
          const V = coneV(b, f, rr!, hh!, ll);
          return fits(b.done({ answer: cm3(piS(V.s)), check: checkV(V, rr!, hh!), doneGoal: '体積が求まった！' }));
        }
        const R = rr!,
          L = ll!;
        const B = calcG(b, fin(powMx(R.s)).s, { label: '底面積を求める', goal: '底面の円の面積を求める', first: `半径 ${M(R.s)} cm の円。面積は $π×$半径の2乗`, shown: `π×#a{${powMx(R.s)}}`, pi: true, unit: "'cm'^2", q: '底面積は、どれ？', ng: [[`2×${R.s}`, 'それは円周の長さだよ'], [`(2×${R.s})^2`, '直径ではなく、半径を2乗しよう']], fig: f.solo(baseLook('b')) });
        const S = calcG(b, `${L.s}×${R.s}`, {
          label: '側面積を求める',
          goal: '側面のおうぎ形の面積を求める',
          first: `側面は、半径が母線 ${M(L.s)} cm のおうぎ形。割合は、半径÷母線`,
          shown: `π×#b{${powMx(L.s)}}×[${R.s}/${L.s}]`,
          next: ['約分する', `$${powMx(L.s)}$ のうちの1つと、分母の $${L.s}$ が約分できる。残りは 母線×半径`],
          pi: true,
          unit: "'cm'^2",
          q: '側面積は、どれ？',
          ng: [[powMx(L.s), 'それは、半径が母線の円ぜんぶの面積。おうぎ形は、その一部分だよ'], [`[1/2]×${L.s}×${R.s}`, '側面は、ひらくと三角形ではなく、おうぎ形になるよ'], h ? [`${h.s}×${R.s}`, 'おうぎ形の半径は、高さではなく母線だよ'] : null],
          why: why('なぜ、割合が 半径÷母線 なの？', 'おうぎ形の弧の長さは、底面の円周と同じ。円周の割合は、**半径の割合**と同じになる。', [
            { lines: [ctr(`[2π×${R.s}/2π×${L.s}]=[${R.s}/${L.s}]`)], note: '上は底面の円周、下は、半径が母線の円の円周' },
            { lines: [ctr('π×l^2×[r/l]=π×l×r')], note: '文字で書くと、側面積は π×母線×半径' },
          ]),
          fig: f.solo(baseLook('s')),
        });
        const A = calcG(b, `${S.s}+${B.s}`, {
          label: '表面積を求める',
          goal: '側面積と底面積をたす',
          first: '側面のおうぎ形と、底面の円をたす',
          shown: `${piS(S.s)}+${piS(B.s)}`,
          next: ['π でまとめる', 'どちらも π の何倍か。数の部分をたす'],
          pi: true,
          unit: "'cm'^2",
          q: '表面積は、どれ？',
          ng: [[S.s, '底面の円をたすのを、わすれていないかな'], [`${S.s}+${B.s}×2`, '円錐の底面は、1つだけだよ']],
          fig: f.solo({ lines: { OA: { pen: 'b', w: 3.4, hot: true }, AH: { pen: 'a', w: 3.4, hot: true } } }),
          why: why('なぜ、この2つをたすの？', '表面積は、**展開図の面積**と同じ。円錐を開くと、おうぎ形1つと、円1つになる。', [
            { play: [0, 0.5, 1].map((t) => coneNetScene(t, N(R) / N(L))), note: 'おうぎ形が側面、円が底面', ms: 900 },
          ]),
        });
        return fits(b.done({ answer: cm2(sumPi(A.s)), check: `表面積は $π×$半径$×$（母線＋半径）と、まとめて計算してもよい。$π×${R.s}×(${L.s}+${R.s})=${sumPi(A.s)}$ で、同じ！`, doneGoal: '表面積が求まった！' }));
      },
    };
  },
};
/** 項が2つある数（9+9√2）に π をつけるときは、かっこに入れる */
const sumPi = (s: string): string => (/\d[+-]|\}[+-]/.test(s) ? `(${s})π` : piS(s));

/* ---- おうぎ形から組み立てる ---- */

const fan: Part1 = {
  kind: {
    k: 'fan',
    name: 'おうぎ形から円錐',
    group: '角錐・円錐',
    sub: '展開図の半径と中心角から',
    form: '側面が、半径 {0} cm、中心角 {1}° の\nおうぎ形になる円錐の{a}は？',
    f: [F1('半径'), { name: '中心角', ops: '', size: 's' }],
    o: [{ name: '求めるもの', items: [{ v: 'h', t: '高さ' }, { v: 'v', t: '体積' }] }],
    ex: [vals('fan', [9, 120], ['h']), vals('fan', [6, 180], ['v']), vals('fan', [12, 90], ['v'])],
  },
  read(v): Job {
    const l = rLen(v, 0, '半径'),
      g = rInt(v.f[1], '中心角', { min: 1, max: 359 });
    const L = ratOf(l, 'おうぎ形の半径');
    const rq0 = Q(L.n * g, L.d * 360);
    const r: Len = { ...fin(`${nMx(rq0)}`), s: nMx(rq0) };
    const w = v.o[0] as 'h' | 'v';
    const h0 = legOf(l, r);
    const a0 = 270 - g / 2,
      a1 = 270 + g / 2;
    const pol = (d: number): P2 => [Math.cos(d * RAD), Math.sin(d * RAD)];
    const fanBody: El[] = [arc('n-f', [0, 0], 1, a0, a1, { pie: true, pen: 'a', fill: 0.14, w: 2 }), arc('n-rim', [0, 0], 1, a0, a1, { pen: 'e', w: 3.4 })];
    const ext: P2[] = [[0, 0], ...Array.from({ length: 13 }, (_, i) => pol(a0 + ((a1 - a0) * i) / 12))];
    const fp = planePane('n', { O: [0, 0], A: pol(a0), B: pol(a1) }, `半径 ${T(l)}、中心角 ${g}° のおうぎ形`, { body: fanBody, ext });
    const fl: Look = { names: 'O', labs: { OA: l.s }, ...(g <= 180 ? { angs: [{ a: 'AOB', v: `${g}°`, r: 18 }] } : {}) };
    const f0 = new Fig(fp, g <= 180 ? fl : { ...fl });
    const big = (): Scene => {
      const s = f0.solo();
      if (g <= 180) return s;
      /* 180° より大きい角は、小さいほうに印がつかないように、自分で書く */
      const o = s.els.find((e) => e.id === 'n-f') as Extract<El, { k: 'arc' }>;
      return { ...s, els: [...s.els, { ...o, id: 'n-ag', r: 18, line: true, pie: false, fill: 0, pen: 'k', w: 1.8 }, { k: 'txt', id: 'n-at', p: [o.c[0], o.c[1] - 32], v: `${g}°`, size: 13 }] };
    };
    return {
      text: `半径${T(l)}・中心角${g}°のおうぎ形の円錐の${CW[w === 'h' ? 'x' : 'v'].replace('残りの長さ', '高さ')}`,
      ask: { text: `半径 ${M(l.s)} cm、中心角 $${g}°$ のおうぎ形を側面とする円錐がある。この円錐の${w === 'h' ? '高さ' : '体積'}を求めよう。` },
      start: `円錐の${w === 'h' ? '高さ' : '体積'}を求める`,
      pic: big,
      solve() {
        const b = steps();
        b.start(ctr(`"半径 "${l.s}," 中心角 "${g}°`), { label: '展開図の側面', goal: `円錐の${w === 'h' ? '高さ' : '体積'}を求める`, desc: `このおうぎ形をまるめると、円錐の側面になる。おうぎ形の半径 ${M(l.s)} が、母線`, fig: big() });
        const f = coneFig(N(r), N(h0), { labs: { OA: { v: l.s, pen: 'b' } }, lines: { AH: { pen: 'a', w: 2.4 }, OA: { pen: 'b', w: 2.6 } } });
        const two = (p: Look): Scene => f.duo(p, { ...fp, id: 'n' }, { names: 'O' });
        b.group({
          label: '底面の半径を求める',
          goal: 'おうぎ形の弧と、底面の円周が等しいことを使う',
          desc: `弧の長さ＝底面の円周。半径は $${r.s}$ cm`,
          quiz: chooseVal('底面の半径は、どれ？', cm(r.s), [
            [cm(l.s), 'それは母線の長さ。おうぎ形の半径は、組み立てると母線になるよ'],
            [cm(nMx(Q(L.n * g, L.d * 180))), '円周の割合と、半径の割合は同じ。2倍になっていないかな'],
            [cm(nMx(Q(L.n * (360 - g), L.d * 360))), `割合は $[${g}/360]$ だよ。残りのほうを使っていないかな`],
          ]),
        });
        const p0 = Q(g, 360);
        b.step(eq('2π×r', `2π×${l.s}×[${g}/360]`), { label: '弧と円周を等しくする', desc: '#e{赤い弧} が、組み立てると底面の円周にぴったり重なる', fig: two({ labs: { AH: { v: 'r', pen: 'a' } } }), fresh: true, why: whyAngle('r', l.s, `${g}`, 'r') });
        b.step(eq('r', `${l.s}×[${g}/360]`), { label: '両辺を 2π でわる', desc: `半径は、母線の $[${nMx(p0.d === 1 ? p0 : Q(p0.n))}/${p0.d}]$ 倍`, fig: two({ labs: { AH: { v: 'r', pen: 'a', hot: true } } }) });
        b.step(eq('r', r.s), { label: '計算する', desc: `底面の半径は $${r.s}$ cm`, fig: two({ labs: { AH: { v: r.s, pen: 'a', hot: true } } }) });
        f.set({ labs: { AH: { v: r.s, pen: 'a' } }, lines: { OH: { pen: 'c', w: 2.4, dash: true } } });
        const h = triO(b, f, { AH: r, OA: l }, 'OH');
        if (w === 'h') return fits(b.done({ answer: cm(h.s), check: `母線は、2乗の和でもどせる。$${powMx(r.s)}+${powMx(h.s)}=${nMx(sqOf(l))}$ で、$${powMx(l.s)}$ と同じ！ 底面の円周 $${piS(nMx(Q(2 * rq0.n, rq0.d)))}$ と、弧の長さも同じ`, doneGoal: '高さが求まった！' }));
        const V = coneV(b, f, r, h, l);
        return fits(b.done({ answer: cm3(piS(V.s)), check: checkV(V, r, h), doneGoal: '体積が求まった！' }));
      },
    };
  },
};

/* ---- 投影図 ---- */

const proj: Part1 = {
  kind: {
    k: 'proj',
    name: '投影図の錐',
    group: '角錐・円錐',
    sub: '立面図・平面図から体積',
    form: '立面図が、底辺 {0} cm、等しい辺 {1} cm の\n二等辺三角形、平面図が{a}の立体の体積は？',
    f: [F1('底辺'), F1('等しい辺')],
    o: [{ name: '平面図', items: [{ v: 'circ', t: '円' }, { v: 'quad', t: '正方形' }] }],
    ex: [vals('proj', [6, 5], ['circ']), vals('proj', [6, 5], ['quad']), vals('proj', [8, 6], ['circ'])],
    note: '正方形のときは、底面の1辺が、立面図の底辺と平行なもの',
  },
  read(v): Job {
    const a = rLen(v, 0, '底辺'),
      l = rLen(v, 1, '等しい辺');
    const round = v.o[0] === 'circ';
    const m = halfOf(a);
    if (N(l) <= N(m) + 1e-9) throw new UserError(`この長さだと、三角形になりません。等しい辺を、${T(m)} cm より長くしてください`);
    const h0 = N(legOf(l, m));
    const [x, z] = shape(N(a), h0);
    const q = x / 2;
    /* 上が立面図、下が平面図。まん中の線は、画面のさかい目 */
    const g = 0.14;
    const cy = -g - q;
    const body: El[] = [
      seg('gl', [-q - 0.3, -g / 2], [q + 0.3, -g / 2], { pen: 'g', w: 1.6 }),
      poly('el', [[-q, 0], [q, 0], [0, z]], { w: 2.2, pen: 'k', fill: 0.05 }),
      ...(round ? [circ('pl', [0, cy], q, { w: 2.2, fill: 0.05 })] : [poly('pl', [[-q, cy - q], [q, cy - q], [q, cy + q], [-q, cy + q]], { w: 2.2, fill: 0.05 }), seg('pd1', [-q, cy - q], [q, cy + q], { w: 1.8 }), seg('pd2', [q, cy - q], [-q, cy + q], { w: 1.8 })]),
    ];
    const pane = planePane('s', { O: [0, z], H: [0, 0], A: [-q, 0], B: [q, 0] }, `投影図。上の立面図は二等辺三角形、下の平面図は${round ? '円' : '正方形'}`, { body, ext: [[0, cy - q], [-q - 0.3, 0], [q + 0.3, 0]] });
    const mk = (): Fig => new Fig(pane, { names: 'O A B', labs: { AB: a.s, OB: l.s } }, { mar: [20, 14, 20, 14] });
    const name = round ? '円錐' : '正四角錐';
    return {
      text: `投影図が二等辺三角形と${round ? '円' : '正方形'}の立体の体積`,
      ask: { text: `投影図の、立面図は、底辺 ${M(a.s)} cm、ほかの2辺 ${M(l.s)} cm の二等辺三角形、平面図は${round ? '円' : '正方形'}。この立体の体積を求めよう。` },
      start: '投影図が表す立体の体積を求める',
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`AB=${a.s}," "OA=OB=${l.s}`), { label: '投影図', goal: '立体の体積を求める', desc: '上が立面図（正面から見た図）、下が平面図（真上から見た図）', fig: f.solo() });
        /* 立体の見取図を、右に出す */
        const cam: Cam = round ? CAM0 : { yaw: -24, pitch: 20 };
        const sol: Pane = round ? { ...conePane(N(m), h0), id: 'v' } : (() => {
          const s = pyramid([[-q, -q], [q, -q], [q, q], [-q, q]], [0, 0, z]);
          return { ...solidPane({ O: s.v[4], H: [0, 0, 0] }, cam, solidEls('t', s, { cam, fill: 0.06 }), '正四角錐の見取図', s.v.map((p) => { const c = cam.yaw * RAD, t = cam.pitch * RAD; const X = p[0] * Math.cos(c) - p[1] * Math.sin(c), Y = p[0] * Math.sin(c) + p[1] * Math.cos(c); return [X, p[2] * Math.cos(t) + Y * Math.sin(t)] as P2; })), id: 'v' };
        })();
        const sol2: Pane = { ...sol, body: sol.body!.map((e) => ({ ...e, id: `v${e.id}` })) };
        b.add([ctr(`"立体は "${name}`)], {
          label: '立体を見分ける',
          goal: '2つの図から、どんな立体かを考える',
          desc: `正面から三角形、真上から${round ? '円' : '正方形'}に見える立体は、${name}`,
          fresh: true,
          fig: f.duo({}, sol2, { names: 'O', lines: { OH: { pen: 'c', w: 2.8 } } }),
          quiz: choose('この投影図の立体は、どれ？', name, [
            [round ? '正四角錐' : '円錐', '真上から見た図（下の図）の形が、底面の形だよ'],
            [round ? '円柱' : '正四角柱', '正面から見ると、上がとがっているね'],
            ['三角柱', '三角柱なら、真上から見ると長方形に見えるよ'],
          ]),
          why: why('どうして、立体が分かるの？', '**平面図は底面の形**を、**立面図は柱か錐か**を教えてくれる。', [
            { text: '立面図が三角形なら、上がとがっているので「錐」。長方形なら「柱」。' },
            { text: `平面図が${round ? '円なので、底面は円。円錐だと分かる。' : '正方形で、対角線の線が見える。底面が正方形で、真ん中に頂点がある正四角錐だと分かる。'}` },
          ]),
        });
        f.set({ names: 'O A B H', lines: { OH: { pen: 'c', w: 2.6 } }, labs: { AB: null, AH: { v: m.s, pen: 'a' }, OB: null, OA: { v: l.s, pen: 'b' } } });
        const h = take(b, f, {
          legs: ['AH', 'OH'],
          hyp: 'OA',
          v: { AH: m, OA: l },
          goal: '高さ $OH$ を辺にもつ、直角三角形を見つける',
          desc: `立面図の三角形の高さが、立体の高さ。$AH$ は底辺の半分で $${m.s}$`,
          say: '$△OAH$ は、$∠H=90°$ の直角三角形',
          why: why('なぜ、立面図で高さが分かるの？', '立面図は、立体を**真正面**から見た図。底面に垂直な高さ $OH$ は、本当の長さのまま見える。', [
            { text: `立面図の $OA$ は、${round ? '円錐の母線。横のはしにあるので、本当の長さで見える。' : '正四角錐では、側面の三角形の高さ。側面を真横から見ているので、「ほかの辺」ではないよ。'}` },
            { lines: [ctr(`AH=[1/2]×${a.s}=${m.s}`)], note: '二等辺三角形の高さは、底辺を2等分する' },
          ]),
          quiz: askTri('OH', 'OAH', [['OAB', '$OAB$ は二等辺三角形。高さで半分に分けてみよう'], ['HAB', '$H$・$A$・$B$ は、まっすぐならんでいて、三角形にならないよ']]),
        });
        if (round) {
          const V = coneV(b, f, m, h, l);
          return fits(b.done({ answer: cm3(piS(V.s)), check: checkV(V, m, h), doneGoal: '体積が求まった！' }));
        }
        const S = calcG(b, `${a.s}×${a.s}`, { label: '底面積を求める', goal: '底面の正方形の面積を求める', first: `底面の1辺は、立面図の底辺と同じ ${M(a.s)} cm`, unit: "'cm'^2", fig: f.solo({ lines: { AB: { pen: 'a', w: 3.4, hot: true }, OH: null }, names: 'O A B', labs: { AB: { v: a.s, pen: 'a' }, AH: null, OH: null } }) });
        const V = pyrVolume(b, f, S, h, 'OH', null, { bad: [[`[1/3]×${S.s}×${l.s}`, 'ななめの辺は高さではないよ。高さは、底面に垂直な $OH$'], [`[1/2]×${S.s}×${h.s}`, '三角形の面積の $[1/2]$ と、まざっていないかな']] });
        return fits(b.done({ answer: cm3(V.s), check: `3倍すると $${V.s}×3=${fin(`${V.s}×3`).s}$。底面と高さが同じ直方体の体積 $${S.s}×${h.s}=${fin(`${S.s}×${h.s}`).s}$ と同じ！`, doneGoal: '体積が求まった！' }));
      },
    };
  },
};

export const CONES: Part1[] = [cone, fan, proj];
export { coneFig };
