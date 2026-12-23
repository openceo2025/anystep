/* いろいろな角の作図（15°・22.5°きざみ）と、正三角形・正方形・正六角形・正八角形。
 *
 * 角の計画：もとになる手は「正三角形の 60°」「垂線の 90°」「二等分」の3つだけ。
 * ほしい角から逆に、いちばん手の少ない組み合わせをさがす（7.5° を1とした整数で計算する）。 */
import { UserError } from '../../core/step.ts';
import { polar, type P2 } from '../../figure/geom.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { Quiz } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { an, area, choose, cm, cut, dg, doAB, doOn, eqs, ln, M, np, num, numField, pt, rule, sp, Work, type Sub } from './hands.ts';
import { by, cir, nameAt, Pad, round, type It, type Pen } from './pad.ts';
import * as Y from './whys.ts';

/* ---- 計画 ---- */

type Act = { k: 'sixty'; from: number; s: 1 | -1; to: number } | { k: 'right'; to: 12 } | { k: 'bi'; x: number; y: number; to: number };
const U = 7.5;
const EASY = [0, 8, 12, 24];
/** 角 goal（7.5° を1とした数）をつくる手順を、手の少ない順に2とおりまで */
export function plans(goal: number): Act[][] {
  const found: { c: number; a: Act[] }[] = [];
  const same = (a: Act, b: Act): boolean => JSON.stringify(a) === JSON.stringify(b);
  const walk = (rays: number[], acts: Act[], cost: number): void => {
    if (rays.includes(goal)) {
      /* どの手も、あとで使われているか（むだな手のある手順は、のぞく） */
      const need = new Set([goal]);
      for (const a of [...acts].reverse()) {
        if (!need.has(a.to)) return;
        if (a.k === 'sixty') need.add(a.from);
        else if (a.k === 'bi') [a.x, a.y].forEach((q) => need.add(q));
      }
      const key = (l: Act[]): string => l.map((a) => JSON.stringify(a)).sort().join();
      if (!found.some((f) => key(f.a) === key(acts))) found.push({ c: cost, a: acts });
      return;
    }
    if (acts.length >= 4) return;
    const next = (a: Act, c: number): void => {
      if (a.to <= 0 || a.to >= 24 || rays.includes(a.to) || cost + c > 13.5) return;
      walk([...rays, a.to], [...acts, a], cost + c);
    };
    for (const r of rays) for (const s of [1, -1] as const) next({ k: 'sixty', from: r, s, to: r + 8 * s }, 2 + (r === 24 ? 0.5 : 0) + (EASY.includes(r) ? 0 : 0.7));
    if (!rays.includes(12)) next({ k: 'right', to: 12 }, 3);
    for (const p of rays)
      for (const q of rays) {
        if (p >= q || (p + q) % 2 || q - p < 2 || (p === 0 && q === 24)) continue;
        next({ k: 'bi', x: p, y: q, to: (p + q) / 2 }, 3);
      }
  };
  walk([0, 24], [], 0);
  found.sort((p, q) => p.c - q.c || p.a.length - q.a.length);
  const first = found[0],
    end = (f: { a: Act[] }): Act => f.a[f.a.length - 1];
  const other = found
    .filter((f) => f !== first)
    .map((f) => ({ ...f, c: f.c + (same(end(f), end(first)) ? 4 : 0) }))
    .sort((p, q) => p.c - q.c)[0];
  return first ? [first.a, ...(other && goal !== 8 ? [other.a] : [])] : [];
}
const deg = (u: number): number => u * U;
const d$ = (u: number): string => dg(deg(u));
/** その手を、角の式で書く */
function formula(a: Act): string {
  if (a.k === 'right') return '180°÷2';
  if (a.k === 'sixty') return a.from === 0 ? '60°' : `${d$(a.from)}${a.s > 0 ? '+' : '-'}60°`;
  return a.x === 0 ? `${d$(a.y)}÷2` : `${d$(a.x)}+(${d$(a.y)}-${d$(a.x)})÷2`;
}

interface Ang {
  u: number;
  way: 1 | 2;
}
const O: P2 = [171, 34];
const LEN = 138;
const HGT = 212;
const tip = (u: number, l: number = LEN): P2 => polar(O, l, deg(u));

export const angk: Sub<Ang> = {
  kind: {
    k: 'ang',
    name: 'いろいろな角',
    group: '角・三角形・図形',
    sub: '60°・45°・75°・135° など',
    form: '{0}° の角を作図する（{a}）',
    f: [numField('角の大きさ')],
    o: [{ name: 'しかた', items: [{ v: 'a', t: '手が少ないしかた' }, { v: 'b', t: 'べつのしかた' }] }],
    ex: [vals('ang', [60], ['a']), vals('ang', [45], ['a']), vals('ang', [75], ['a']), vals('ang', [30], ['b']), vals('ang', [135], ['a'])],
    note: '$15°$、$22.5°$、$75°$、$105°$ など、$7.5°$ きざみの角ができる',
  },
  read(v) {
    const x = num(v, 0, '角の大きさ', 0, 180, '°', '180° より小さい角を考えます');
    if (x >= 180) throw new UserError('角の大きさは、180° より小さくしてください');
    if (x < 15) throw new UserError('角の大きさは、15° 以上にしてください（せまい角は、弧が重なって、図が見にくくなるため）');
    if (x % U) throw new UserError(`${x}° は、60° と 90° の二等分や、たし算・ひき算ではつくれません。15°、45°、75°、22.5° のように、7.5° ずつの角にしてください`);
    const u = x / U;
    const ps = plans(u);
    if (!ps.length || u < 2 || u > 22) throw new UserError(`${x}° は、手がとても多くなって、図が見にくくなります。15° から 165° までの角にしてください`);
    return { u, way: rOpt(v, 0, ['a', 'b']) === 'b' ? 2 : 1 };
  },
  pad: () => new Pad(HGT, [ln('oa', O, [334, O[1]]), pt('O', O, { dir: 270 }), pt('A', [324, O[1]], { bare: true, dir: 270 })], '半直線OA'),
  text: (p) => `${deg(p.u)}° の角の作図${p.way === 2 ? '（べつのしかた）' : ''}`,
  ask: (p) => ({ text: `${M(`∠AOB=${d$(p.u)}`)} となる半直線 $OB$ を作図しよう。${p.way === 2 && p.u !== 8 ? '（べつのしかたで）' : ''}` }),
  start: (p) => `∠AOB＝${deg(p.u)}° となる線をかく`,
  solve(p) {
    const w = new Work(this.pad(p));
    const ps = plans(p.u),
      acts = ps[p.way - 1] ?? ps[0],
      last = acts[acts.length - 1];
    const T = d$(p.u);
    w.start(`${M(`∠AOB=${T}`)} となる半直線 $OB$ をかく`, {
      label: '問題の図',
      desc: `分度器は使わない。${acts.length === 1 ? 'この大きさの角は、基本の作図や、よく知っている図形の中にある' : '**$60°$（正三角形）**、**$90°$（垂線）**、**二等分** を組み合わせる'}${p.way === 2 && !ps[1] ? `。${M(T)} は、このしかたが、いちばんかきやすい` : ''}`,
      goal: this.start(p),
      /* 1手でつくれる角（60°・90°）では、この「なぜ？」が問いの答えになるので、出さない */
      ...(acts.length === 1 ? {} : { why: Y.plan(deg(p.u)) }),
    });
    /* どう組み合わせるか */
    if (acts.length > 1) {
      const val = (x: number): boolean => Math.abs(x - deg(p.u)) > 1e-9;
      const cand: ([string, string, number] | false)[] = [
        ['90°÷2', '計算すると、何度になるかな？', 45],
        ['60°÷2', '正三角形の角の半分は、何度かな？', 30],
        ['60°+90°', '計算して、ほしい角になるか見てみよう', 150],
        ['60°+60°', '正三角形の角を2つならべると、何度かな？', 120],
        ['60°+90°÷2', 'わり算が先。計算すると、何度かな？', 105],
        ['90°+60°÷2', 'わり算が先。計算すると、何度かな？', 120],
      ];
      const near = cand.filter((c, i): c is [string, string, number] => !!c && val(c[2]) && cand.findIndex((d) => !!d && d[2] === c[2]) === i).sort((a, b) => Math.abs(a[2] - deg(p.u)) - Math.abs(b[2] - deg(p.u)));
      w.group('角の組み合わせ', `${deg(p.u)}° を、60° と 90° からつくる方法を考える`, 'つくれる角の、たし算・ひき算と、二等分で考える', choose(`${M(T)} になる組み合わせは？`, M(formula(last)), near.slice(0, 3).map((c) => [M(c[0]), c[1]])));
      w.note([eq(T, formula(last))], w.show({ temp: [an('want', tip(0), O, tip(p.u), { pen: 'e', r: 40, v: T })], alt: `ほしい角は ${deg(p.u)}度` }), {
        label: '角の組み合わせ',
        desc: last.k === 'bi' ? (last.x === 0 ? `${M(d$(last.y))} をつくって、半分にする` : `${M(d$(last.x))} の線と ${M(d$(last.y))} の線の、まん中を通る線をかく`) : `${M(d$(last.k === 'sixty' ? last.from : 0))} の線から、${last.k === 'sixty' && last.s > 0 ? 'さらに外へ' : 'もどる向きに'} $60°$ をとる`,
      });
    }
    let ext = false;
    const extend = (): void => {
      if (ext) return;
      ext = true;
      w.hand('半直線 $OA$ を、$O$ の反対がわへのばす', w.act([rule('ex', O, [9, O[1]], 'k', 'line')]), { label: 'OA をのばす', desc: '一直線は $180°$。左がわも使えるようになる', why: Y.extend('O', 'A') });
    };
    const PENS: Pen[] = ['a', 'b', 'd', 'c'];
    acts.forEach((a, i) => {
      const fin = i === acts.length - 1;
      const add = (): It[][] => (fin ? [pt('B', tip(a.to, LEN + 4), { bare: true, pen: 'e', dir: deg(a.to), id: 'B' })] : [nameAt(d$(a.to), tip(a.to, LEN), { id: `n${a.to}`, dir: deg(a.to), pen: PENS[i], role: 'mark' })]);
      const goal = `${deg(a.to)}° の線をかく`;
      if (a.k === 'sixty') {
        const r = 74 + (i % 2) * 12;
        const F = tip(a.from, r),
          G = tip(a.to, r);
        const base = a.from === 0 ? '$OA$' : a.from === 24 ? '$OA$ をのばした線' : `${M(d$(a.from))} の線`;
        w.group(`60° をとる`, goal, `${sp(base)}から $60°$ の所に、正三角形をつくって線を引く`, choose(`${sp(base)}から $60°$ をとるには？`, '正三角形をつくる', [
          ['垂線をかいて、だいたい3分の2の所をとる', '目分量では、ぴったりにならないね。$60°$ の角がある図形は？'],
          ['直角三角形をつくる', '3つの角が、ぜんぶ $60°$ になる三角形があったね'],
          ['角の二等分線をかく', '二等分するもとの角は何度？ $120°$ は、まだつくっていないね'],
        ]));
        if (a.from === 24) extend();
        w.hand(`$O$ を中心に、${sp(base)}と交わる弧をかく`, w.act([cut(`s${i}o`, O, [F, G], PENS[i])], { add: [pt('', F, { id: `f${i}`, r: 3.4, pen: PENS[i] })] }), { label: 'O を中心に弧をかく', desc: `幅はすきな長さでよい。${sp(base)}の上に点ができる` });
        w.hand('同じ幅で、いまできた点を中心に弧をかく', w.act([cut(`s${i}f`, F, [G], PENS[i])], { add: [pt('', G, { id: `h${i}`, r: 3.4, pen: PENS[i] })] }), { label: '同じ幅で弧をかく', desc: '$O$、いまの点、弧の交点の3つは、どれも同じきょり。正三角形ができる', why: Y.sixty('O', 'S', 'T', true) });
        w.hand('$O$ と交点を結ぶ', w.act([rule(`r${a.to}`, O, tip(a.to), fin ? 'e' : PENS[i], fin ? 'ans' : 'line')], { add: add(), temp: [an(`k${i}`, tip(a.from), O, tip(a.to), { pen: fin ? 'e' : PENS[i], v: '60°', r: 30 })] }), { label: `${deg(a.to)}° の線を引く`, desc: a.from === 0 ? '正三角形の1つの角だから $60°$' : `$OA$ からは、${M(`${formula(a)}=${d$(a.to)}`)}` });
      } else if (a.k === 'right') {
        w.group('90° をつくる', goal, '$O$ を通る、$OA$ の垂線をかく', choose('$90°$ は、どうつくる？', '$OA$ をのばして、$O$ を通る垂線をかく', [
          ['$OA$ のまま、のばさずに垂線をかく', '$O$ の左がわにも点がいるよ。右がわだけでは、弧が1か所しかとれないね'],
          ['$OA$ の垂直二等分線をかく', 'それだと、$O$ を通らない所に垂線ができるよ'],
        ]));
        extend();
        doOnIn(w, i, PENS[i], fin, add());
      } else {
        const q: Quiz[] = choose(`${M(d$(a.to))} の線は、どの角を二等分する？`, a.x === 0 ? `$OA$ と ${M(d$(a.y))} の線の間` : `${M(d$(a.x))} の線と ${M(d$(a.y === 24 ? 24 : a.y))} の線の間`.replace(' $180°$ の線', '左にのばした線'), [
          a.x !== 0 && [`$OA$ と ${M(d$(a.y))} の線の間`.replace(' $180°$ の線', '左にのばした線'), `そのまん中は ${M(d$(a.y / 2))}。ほしいのは ${M(d$(a.to))} だね`],
          a.x !== 0 && [`$OA$ と ${M(d$(a.x))} の線の間`, `そのまん中は ${M(d$(a.x / 2))}。もっと外がわだよ`],
          a.x === 0 && [`${M(d$(a.y))} の線と、左にのばした線の間`, `そのまん中は、${M(d$(a.y))} より大きい角になるよ`],
          a.x === 0 && ['もとの $OA$ と、左にのばした線の間', '一直線の半分は、何度かな？'],
        ]);
        const size = deg(a.y - a.x);
        w.group(`${deg(a.y) === 180 ? '外がわの角' : `${size}° の角`}を二等分`, goal, `${a.x === 0 ? '$OA$ ' : `${M(d$(a.x))} の線`}と${a.y === 24 ? '左にのばした線' : ` ${M(d$(a.y))} の線`}の間を、半分に分ける`, q);
        if (a.y === 24) extend();
        doABIn(w, i, a, PENS[i], PENS[(i + 1) % 4], fin, add());
      }
    });
    w.group('角をたしかめる', 'ほしい角になったか、計算でたしかめる', '使った角を、式で書いてみる', acts.length === 1 && last.k === 'sixty' ? choose('$O$ と、弧でできた2つの点を結ぶ。この三角形の3つの角は？', 'どれも $60°$', [['どれも $90°$', '三角形の角の和は $180°$ だね。3つとも同じなら、何度？'], ['$60°$、$60°$、$90°$', 'たすと $180°$ をこえてしまうよ']]) : undefined);
    w.note([eq('∠AOB', formula(last) === T ? T : `${formula(last)}=${T}`)], w.show({ add: [an('ans', tip(0), O, tip(p.u), { pen: 'e', r: p.u < 5 ? 46 : 28, v: T })], alt: `角AOBは ${deg(p.u)}度` }), {
      label: '角をたしかめる',
      desc: last.k === 'sixty' && last.from === 0 ? '正三角形の角は、$180°÷3=60°$' : last.k === 'right' ? '一直線の $180°$ を、半分にした' : `${M(formula(last))} を計算すると ${M(T)}`,
      why: acts.length > 1 ? Y.twoWays() : undefined,
    });
    return w.done({
      answer: `半直線 $OB$ をかくと、${M(`∠AOB=${T}`)}`,
      check: p.u === 12 ? '紙の角（かど）を当ててみると、ぴったり重なる。' : p.u < 12 ? `直角（$90°$）とくらべると、${M(`90°-${T}=${d$(12 - p.u)}`)} だけせまい。図の見た目とも合っている。` : `直角（$90°$）より ${M(`${T}-90°=${d$(p.u - 12)}`)} だけ大きい。図の見た目とも合っている。`,
      doneGoal: `${deg(p.u)}° の角がかけた！`,
    });
  },
  make: (t, lv) => (lv <= 2 ? vals('ang', [t.pick([60, 60, 90, 45, 45, 30, 30, 120, 15])], [t.chance(0.85) ? 'a' : 'b']) : vals('ang', [t.pick(['75', '75', '105', '105', '135', '135', '150', '165', '22.5', '67.5'])], [t.chance(0.7) ? 'a' : 'b'])),
};
/** 組み合わせの中の垂線（まとまりは、もう始まっている） */
function doOnIn(w: Work, i: number, pen: Pen, fin: boolean, add: It[][]): void {
  const r = 46,
    A: P2 = [O[0] - r, O[1]],
    B: P2 = [O[0] + r, O[1]],
    C: P2 = [O[0], O[1] + 62];
  w.hand('$O$ を中心に弧をかいて、左右に点をとる', w.act([cut(`p${i}`, O, [A, B], pen)], { add: [pt('', A, { id: `p${i}a`, r: 3, pen }), pt('', B, { id: `p${i}b`, r: 3, pen })] }), { label: 'O を中心に弧をかく', desc: '$O$ が、2つの点のまん中になる' });
  w.hand('その2点から、同じ幅の弧をかく', w.act([cut(`q${i}a`, A, [C], pen), cut(`q${i}b`, B, [C], pen)], { add: [pt('', C, { id: `p${i}c`, r: 3, pen })] }), { label: '2点から同じ幅の弧', desc: '幅は、はじめより広くする' });
  w.hand('$O$ と交点を結ぶ', w.act([rule('r12', O, tip(12), fin ? 'e' : pen, fin ? 'ans' : 'line')], { add, temp: [an(`s${i}`, B, O, C, { right: true, pen: fin ? 'e' : pen })] }), { label: '90° の線を引く', desc: '$OA$ に垂直な線ができた', why: Y.on180('O', 'S', 'T', 'Q', true) });
}
/** 組み合わせの中の二等分線 */
function doABIn(w: Work, i: number, a: { x: number; y: number; to: number }, pen: Pen, pen2: Pen, fin: boolean, add: It[][]): void {
  const size = deg(a.y - a.x);
  const r = (size <= 32 ? 104 : size <= 62 ? 62 : 54) - (i % 2) * 6;
  const h = (size / 2) * (Math.PI / 180);
  const far = Math.min(LEN - 6, Math.max(r * Math.cos(h) + 24, 102));
  const C = tip(a.x, r),
    D = tip(a.y, r),
    E = tip(a.to, far);
  w.hand('$O$ を中心に弧をかいて、2本の線に点をとる', w.act([cut(`b${i}o`, O, [C, D], pen, 11)], { add: [pt('', C, { id: `b${i}c`, r: 3, pen }), pt('', D, { id: `b${i}d`, r: 3, pen })] }), { label: 'O を中心に弧をかく', desc: '$O$ から同じ長さの所に、点が2つできる', why: Y.abFirst('O', '', '', size) });
  w.hand('その2点から、同じ幅の弧をかく', w.act([cut(`b${i}e`, C, [E], pen2), cut(`b${i}f`, D, [E], pen2)], { add: [pt('', E, { id: `b${i}g`, r: 3, pen: pen2 })] }), { label: '2点から同じ幅の弧', desc: 'いまできた2つの点に、順に針をさす。幅は変えない' });
  w.hand('$O$ と交点を結ぶ', w.act([rule(`r${a.to}`, O, tip(a.to), fin ? 'e' : pen, fin ? 'ans' : 'line')], { add }), { label: `${deg(a.to)}° の線を引く`, desc: `2本の線の間の ${M(dg(size))} を、${M(dg(size / 2))} ずつに分けた`, why: Y.abTrue(['O', 'C', 'D', 'E'], O, C, D, E) });
}
void doAB;

/* ---- 正多角形 ---- */

type RegK = 'tri' | 'sq' | 'hex' | 'tric' | 'sqc' | 'oct';
interface Reg {
  k: RegK;
  n: number;
}
const REG: Record<RegK, { t: string; in: boolean }> = {
  tri: { t: '1辺が決まった正三角形', in: false },
  sq: { t: '1辺が決まった正方形', in: false },
  hex: { t: '円に入る正六角形', in: true },
  tric: { t: '円に入る正三角形', in: true },
  sqc: { t: '円に入る正方形', in: true },
  oct: { t: '円に入る正八角形', in: true },
};
const C0: P2 = [171, 108],
  R0 = 82;
export const reg: Sub<Reg> = {
  kind: {
    k: 'reg',
    name: '正多角形',
    group: '角・三角形・図形',
    sub: '正三角形・正方形・正六角形など',
    form: '{a}を作図する\n（1辺、または円の半径 {0} cm）',
    f: [numField('1辺か半径')],
    o: [{ name: '図形', items: (Object.keys(REG) as RegK[]).map((v) => ({ v, t: REG[v].t })) }],
    ex: [vals('reg', [4], ['tri']), vals('reg', [3], ['hex']), vals('reg', [5], ['sq']), vals('reg', [4], ['oct'])],
  },
  read: (v) => ({ k: rOpt(v, 0, ['tri', 'sq', 'hex', 'tric', 'sqc', 'oct']), n: num(v, 0, '1辺か半径の長さ', 1, 30, 'cm', '紙に図をかける長さにするため') }),
  pad(p) {
    if (p.k === 'tri') {
      const A: P2 = [92, 34],
        B: P2 = [250, 34];
      return new Pad(204, [ln('AB', A, B), pt('A', A, { dir: 200 }), pt('B', B, { dir: 340 }), by('ab', A, B, cm(p.n), { dir: 270 })], `線分AB。長さは ${p.n} cm`);
    }
    if (p.k === 'sq') {
      const A: P2 = [118, 48],
        B: P2 = [236, 48];
      return new Pad(206, [ln('AB', A, B), pt('A', A, { dir: 270 }), pt('B', B, { dir: 340 }), by('ab', A, B, cm(p.n), { dir: 270 })], `線分AB。長さは ${p.n} cm`);
    }
    const A = polar(C0, R0, 0);
    return new Pad(216, [cir('c', C0, R0), ln('oa', C0, A), pt('O', C0, { dir: 230 }), pt('A', A, { dir: 0 }), by('r', C0, A, cm(p.n), { dir: 270 })], `中心O、半径 ${p.n} cm の円`);
  },
  text: (p) => (REG[p.k].in ? `半径 ${p.n} cm の円に入る${REG[p.k].t.replace('円に入る', '')}の作図` : `1辺 ${p.n} cm の${REG[p.k].t.replace('1辺が決まった', '')}の作図`),
  ask: (p) => ({ text: REG[p.k].in ? `半径 ${M(cm(p.n))} の円 $O$ がある。\n$A$ を1つの頂点として、この円にぴったり入る **${REG[p.k].t.replace('円に入る', '')}** を作図しよう。` : `線分 $AB$（${M(cm(p.n))}）を1辺とする **${REG[p.k].t.replace('1辺が決まった', '')}** を作図しよう。` }),
  start: (p) => `${REG[p.k].t.replace('円に入る', '円にぴったり入る').replace('1辺が決まった', 'AB を1辺とする')}をかく`,
  solve(p) {
    const w = new Work(this.pad(p));
    const goal = this.start(p);
    if (p.k === 'tri') return solveTri(w, p, goal);
    if (p.k === 'sq') return solveSq(w, p, goal);
    const at = (d: number): P2 => polar(C0, R0, d);
    if (p.k === 'hex' || p.k === 'tric') {
      w.start('円のまわりを、6等分する点を見つける', { label: '問題の図', desc: p.k === 'hex' ? '正六角形の6つの頂点は、円のまわりを6等分した点' : '正三角形の3つの頂点は、円のまわりを3等分した点。6等分ができれば、1つおきにとればいい', goal });
      const n = ['B', 'C', 'D', 'E', 'F'];
      const nm = (i: number): string => (p.k === 'hex' ? n[i - 1] : '');
      const P = (i: number): It[] => pt(nm(i), at(60 * i), { id: `q${i}`, dir: 60 * i, pen: p.k === 'hex' ? undefined : 'a', r: 3.4 });
      w.group('半径の幅で区切る', '円のまわりを、6つに等しく区切る', 'コンパスの幅を、半径 $OA$ のままにして、円を順に区切る', choose('円を6等分するには、コンパスの幅をどうする？', '半径 $OA$ と同じ幅', [
        ['直径と同じ幅', '直径だと、まっすぐ反対がわの1点にしか、とどかないよ'],
        ['半径の半分の幅', '6回では、1まわりできないよ。中心のまわりに、正三角形をならべてみよう'],
      ]));
      w.hand('半径と同じ幅で、$A$ を中心に弧をかく', w.act([cut('h0', at(0), [at(60), at(-60)], 'a')], { add: [P(1), P(5)] }), { label: 'A から区切る', desc: '円との交点が、2つできる。どちらも $A$ から半径と同じ長さ', why: Y.six() });
      w.hand('同じ幅で、できた2点から区切る', w.act([cut('h1', at(60), [at(120)], 'a'), cut('h5', at(-60), [at(-120)], 'a')], { add: [P(2), P(4)] }), { label: '次の点から区切る', desc: '幅は変えない。円の上に、また2つの点ができる' });
      w.hand('同じ幅で、もう1回区切る', w.act([cut('h2', at(120), [at(180)], 'a')], { add: [P(3)] }), { label: '最後の点', desc: 'これで、円のまわりが6つに等しく分かれた' });
      if (p.k === 'hex') {
        w.group('頂点を結ぶ', '6つの点を、順に結ぶ', 'となりの点どうしを、定規で結ぶ', choose('できた正六角形の1辺の長さは？', '半径と同じ', [['半径の2倍', 'それは直径の長さ。コンパスの幅は、どの長さに合わせたかな？'], ['半径の半分', 'コンパスの幅は、どの長さに合わせたかな？']]));
        w.hand('となりの点を順に結ぶ', w.show({ add: [area('ans', [0, 1, 2, 3, 4, 5].map((i) => at(60 * i)), 'e', { line: true, fill: 0.1 })], alt: '円にぴったり入る正六角形' }), { label: '順に結ぶ', desc: '6つの辺が、どれも半径と同じ長さになる' });
        w.note([eq('AB', `OA=${cm(p.n)}`)], w.show({ add: [ln('ob', C0, at(60), { pen: 'b', role: 'mark' }), an('k', at(0), C0, at(60), { pen: 'b', v: '60°' })], alt: '三角形OABは正三角形' }), { label: '1辺の長さ', desc: `$△OAB$ は正三角形。だから、1辺は半径と同じ ${M(cm(p.n))}` });
        return w.done({ answer: `正六角形 $ABCDEF$（1辺は ${M(cm(p.n))}）`, check: `中心のまわりの角は $60°$ が6つで、$60°×6=360°$。ちょうど1まわりになっている。`, doneGoal: '正六角形がかけた！' });
      }
      w.group('1つおきに結ぶ', '6つの点から、3つをえらんで結ぶ', '1つおきの点を結ぶ', choose('正三角形にするには、どの点を結ぶ？', '1つおきの3つの点', [['となりどうしの3つの点', 'それだと、つぶれた三角形になる。3つの辺を等しくしたいね'], ['まっすぐ向かい合う点', '向かい合う2点を結ぶと、直径になるよ']]));
      w.hand('$A$ から1つおきに点を結ぶ', w.show({ add: [area('ans', [0, 2, 4].map((i) => at(60 * i)), 'e', { line: true, fill: 0.1 }), pt('B', at(120), { id: 'q2', dir: 120, r: 3.4 }), pt('C', at(240), { id: 'q4', dir: 240, r: 3.4 })], alt: '円にぴったり入る正三角形ABC' }), { label: '1つおきに結ぶ', desc: '円のまわりを3等分した点だから、3つの辺は等しい' });
      w.note([ctr('∠AOB=∠BOC=∠COA=120°')], w.show({ add: [ln('ob', C0, at(120), { pen: 'b', role: 'mark' }), ln('oc', C0, at(240), { pen: 'b', role: 'mark' }), an('k', at(0), C0, at(120), { pen: 'b', v: '120°' })], alt: '中心のまわりの角は、120度が3つ' }), { label: '中心の角', desc: '$60°$ の2つ分だから $120°$。3つで、ちょうど1まわり' });
      return w.done({ answer: '正三角形 $ABC$（3つの頂点が、円を3等分する）', check: '$120°×3=360°$。ちょうど1まわりになっている。', doneGoal: '正三角形がかけた！' });
    }
    /* 正方形・正八角形 */
    const oct = p.k === 'oct';
    const nm = oct ? { l: 'E', u: 'C', d: 'G' } : { l: 'C', u: 'B', d: 'D' };
    w.start(oct ? '円のまわりを、8等分する点を見つける' : '円のまわりを、4等分する点を見つける', { label: '問題の図', desc: oct ? 'まず4等分して、それぞれを二等分すると、8等分になる' : '正方形の対角線は、長さが等しくて、まん中で垂直に交わる', goal });
    const X0: P2 = [C0[0] - R0 - 30, C0[1]];
    w.group('直径をかく', 'A の反対がわの頂点を見つける', `半径 $AO$ をのばして、直径にする`, choose('$A$ の反対がわの頂点は、どうやって見つける？', '$AO$ をのばして、円と交わる点をとる', [['$A$ から、半径の幅で円を区切る', 'それは、円を6等分するときのしかただね。まっすぐ反対がわの点は？'], ['円の左のはしに見える所をとる', '目分量では、ずれてしまうよ']]));
    w.hand('$AO$ をのばして、円との交点をとる', w.act([rule('di', C0, X0, 'k', 'line')], { add: [pt(nm.l, at(180), { dir: 200 })] }), { label: '直径をかく', desc: `交点を ${M(nm.l)} とする。${M('A' + nm.l)} は、円の直径` });
    doOn(w, np('O', C0), [1, 0], [0, 1], {
      id: 'v',
      pen: 'a',
      pen2: 'b',
      r: 40,
      far: 56,
      line: `直径 ${M('A' + nm.l)}`,
      label: 'O で垂線をかく',
      goal: `直径 A${nm.l} に垂直な、もう1つの直径をかく`,
      desc: `$O$ を通る、${M('A' + nm.l)} の垂線をかく`,
      quiz: choose('残りの2つの点は、どう見つける？', `$O$ を通る、${M('A' + nm.l)} の垂線をかく`, [['半径の幅で、円を区切る', 'それは、円を6等分するときのしかた。$360°÷4$ は何度かな？'], [`${M('A' + nm.l)} に平行な線をかく`, '中心のまわりを4つに等しく分けるから、角は $90°$ だね']]),
      span: [polar(C0, 104, 270), polar(C0, 104, 90)],
      add: [pt(nm.u, at(90), { dir: 60 }), pt(nm.d, at(270), { dir: 300 })],
      tail: `。円との交点を ${M(nm.u)}、${M(nm.d)} とする`,
    });
    if (!oct) {
      w.group('頂点を結ぶ', '4つの点を、順に結ぶ', 'となりの点どうしを結ぶ', choose('四角形 $ABCD$ が正方形といえるのは、なぜ？', '対角線の長さが等しく、垂直に交わるから', [['4つの点が、円の上にあるから', '円の上に4つ点をとるだけなら、長方形やほかの四角形にもなるよ'], ['辺の長さを、コンパスでうつしたから', 'こんどは、辺の長さはうつしていないね。対角線に目をつけよう']]));
      w.hand('$A$、$B$、$C$、$D$ を順に結ぶ', w.show({ add: [area('ans', [0, 90, 180, 270].map(at), 'e', { line: true, fill: 0.1 })], alt: '円にぴったり入る正方形ABCD' }), { label: '順に結ぶ', desc: '円のまわりが4等分されているから、4つの辺は等しい', why: Y.on180('O', 'A', 'C', 'B') });
      w.note([ctr('AC⊥BD')], w.show({ add: [eqs('d1', C0, at(0), 1, 'c'), eqs('d2', C0, at(90), 1, 'c'), eqs('d3', C0, at(180), 1, 'c'), eqs('d4', C0, at(270), 1, 'c')], alt: '中心から4つの頂点までの長さが等しい' }), { label: '対角線を見る', desc: '中心から4つの頂点までは、どれも半径。対角線は長さが等しく、垂直に交わる', why: Y.radius('O', 'なぜ、対角線の長さが等しいの？', '対角線は、どちらも半径2つぶん、つまり直径だから等しい。') });
      return w.done({ answer: '正方形 $ABCD$', check: `対角線 $AC$ は直径だから、${M(`${nMx(p.n, true)}×2=${cm(p.n * 2)}`)}。$BD$ も同じ長さになっている。`, doneGoal: '正方形がかけた！' });
    }
    const far = 62;
    const bis = (id: string, a0: number, a1: number, A: string, B: string, u: string, d: string, pen: Pen, q?: Quiz[]): void => {
      const m = (a0 + a1) / 2;
      doAB(w, np('O', C0), np(A, at(a0)), np(B, at(a1)), {
        id,
        pen,
        pen2: pen,
        name: `${A}O${B}`,
        r: 34,
        far,
        end: polar(C0, 100, m),
        label: `∠${A}O${B} の二等分線`,
        goal: `90° を半分に分けて、45° の線をかく`,
        desc: `${M(`∠${A}O${B}`)} の二等分線をかいて、反対がわへものばす`,
        quiz: q,
        add: [ln(`${id}x`, C0, polar(C0, 100, m + 180), { pen, w: 1.8, role: 'line' }), pt(u, at(m), { dir: m + 20 }), pt(d, at(m + 180), { dir: m + 200 })],
        tail: `。反対がわへものばして、円との交点を ${M(u)}、${M(d)} とする`,
      });
    };
    bis('b1', 0, 90, 'A', 'C', 'B', 'F', 'd', choose('$AC$ の間を2つに分ける点は、どう見つける？', '$∠AOC$ の二等分線をかく', [['$∠AOC$ の中に、正三角形をつくる', '正三角形の角は $60°$。$90°$ の半分は何度かな？'], ['$OA$ の垂直二等分線をかく', '中心の角を、半分に分けたいね']]));
    bis('b2', 90, 180, 'C', 'E', 'D', 'H', 'c');
    w.group('頂点を結ぶ', '8つの点を、順に結ぶ', 'となりの点どうしを結ぶ', choose('となりの頂点と中心がつくる角は、何度？', '$45°$', [['$60°$', '$60°$ なら、6つで1まわりしてしまうよ'], ['$90°$', '$90°$ を、二等分したね']]));
    w.hand('8つの点を順に結ぶ', w.show({ add: [area('ans', [0, 45, 90, 135, 180, 225, 270, 315].map(at), 'e', { line: true, fill: 0.1 })], alt: '円にぴったり入る正八角形' }), { label: '順に結ぶ', desc: '$360°÷8=45°$ ずつに分かれているから、8つの辺は等しい', why: Y.eight() });
    return w.done({ answer: '正八角形 $ABCDEFGH$', check: '$45°×8=360°$。ちょうど1まわりになっている。', doneGoal: '正八角形がかけた！' });
  },
  make: (t, lv) => vals('reg', [t.ri(3, 9)], [lv <= 2 ? t.pick(['tri', 'tri', 'hex', 'hex', 'sq', 'tric', 'sqc']) : t.pick(['oct', 'tric', 'sq'])]),
};
function solveTri(w: Work, p: Reg, goal: string): ReturnType<Work['done']> {
  const A: P2 = [92, 34],
    B: P2 = [250, 34],
    C = polar(A, 158, 60);
  w.start('$AB$ と同じ長さの辺を、あと2つつくる', { label: '問題の図', desc: '正三角形は、**3つの辺の長さが等しい** 三角形。長さは、コンパスでうつせる', goal, why: Y.carryLen() });
  w.group('A を中心に弧をかく', 'A から、AB と同じ長さの所をさがす', '針を $A$ に、鉛筆を $B$ に合わせて弧をかく', choose('コンパスの幅は、どうする？', '$AB$ と同じ長さ', [['$AB$ の半分より広ければ、どこでもよい', 'それは垂直二等分線のとき。こんどは、3つの辺を等しくしたいね'], ['$AB$ の2倍', '辺の長さが、$AB$ と等しくなるようにしよう']]));
  w.hand('$AB$ の幅で、$A$ を中心に弧をかく', w.act([cut('a', A, [C], 'a')]), { label: 'A を中心に弧をかく', desc: 'この弧の上の点は、どこも $A$ から $AB$ と同じ長さ', why: Y.radius('A') });
  w.group('B を中心に弧をかく', 'B からも、同じ長さの所をさがす', '幅を変えずに、針を $B$ にさしかえる', choose('次は、どうする？', '同じ幅のまま、$B$ を中心に弧をかく', [['$C$ がありそうな所に、点を打つ', '目分量では、ずれてしまう。もう1つの弧で決めよう'], ['幅を少しせまくして、$B$ を中心に弧をかく', '$BC$ の長さも、$AB$ と同じにしたいね']]));
  w.hand('同じ幅で、$B$ を中心に弧をかく', w.act([cut('b', B, [C], 'a')], { add: [pt('C', C, { dir: 90 })] }), { label: 'B を中心に弧をかく', desc: '2つの弧の交点を $C$ とする。$AC$ も $BC$ も、$AB$ と同じ長さ', why: Y.sixty('A', 'B', 'C') });
  w.group('辺を引く', '3つの頂点を結ぶ', '$A$ と $C$、$B$ と $C$ を結ぶ', choose('$∠CAB$ の大きさは？', '$60°$', [['$45°$', '正三角形の3つの角は等しくて、和は $180°$ だね'], ['$90°$', '3つとも $90°$ だと、和が $180°$ をこえてしまうよ']]));
  w.hand('$AC$、$BC$ を引く', w.act([rule('r1', A, C, 'e', 'ans'), rule('r2', B, C, 'e', 'ans')], { add: [ln('r3', A, B, { pen: 'e', w: 3, role: 'mark' }), area('t', [A, B, C], 'e', { fill: 0.1 })] }), { label: '辺を引く', desc: '3つの辺が、どれも同じ長さになった' });
  w.note([eq('AB', `BC=CA=${cm(p.n)}`)], w.show({ hide: ['r3'], add: [eqs('e1', A, B, 1, 'a'), eqs('e2', B, C, 1, 'a'), eqs('e3', C, A, 1, 'a'), an('k', B, A, C, { pen: 'c', v: '60°' })], alt: '3つの辺が等しい正三角形。角は60度' }), { label: '長さをたしかめる', desc: 'どれも同じコンパスの幅。1つの角は $180°÷3=60°$' });
  return w.done({ answer: '正三角形 $ABC$', check: `コンパスの幅を変えずに、$C$ を中心に弧をかいてみよう。$A$ と $B$ の両方を通る。`, doneGoal: '正三角形がかけた！' });
}
function solveSq(w: Work, p: Reg, goal: string): ReturnType<Work['done']> {
  const A: P2 = [118, 48],
    B: P2 = [236, 48],
    D: P2 = [118, 166],
    C: P2 = [236, 166];
  w.start('$A$ で直角をつくって、$AB$ と同じ長さをうつす', { label: '問題の図', desc: '正方形は、**角がぜんぶ $90°$** で、**辺の長さがぜんぶ等しい** 四角形', goal });
  w.group('AB をのばす', '点 A で垂線をかく用意をする', '線分 $AB$ を、$A$ の左へのばす', choose('$A$ を通る垂線をかきたい。はじめに、どうする？', '$AB$ を $A$ の外がわへのばす', [['そのまま $A$ を中心に弧をかく', '右がわにしか点がとれないね。$A$ の両がわに、点が2つほしい'], ['$AB$ の垂直二等分線をかく', 'それだと、$A$ ではなく、まん中に垂線ができるよ']]));
  w.hand('線分 $AB$ を、$A$ の左へのばす', w.act([rule('ex', A, [40, 48], 'k', 'line')]), { label: 'AB をのばす', desc: '$A$ のまわりが、一直線になる', why: Y.extend('A', 'B') });
  doOn(w, np('A', A), [1, 0], [0, 1], { id: 'v', pen: 'a', pen2: 'b', r: 44, far: 70, line: '直線 $AB$', span: [A, [118, 196]], goal: 'A で直角をつくる' });
  w.group('長さをうつす', '残りの頂点を、AB と同じ長さで決める', 'コンパスを $AB$ の長さに合わせて、うつす', choose('$D$、$C$ を決めるとき、コンパスの幅は？', '$AB$ と同じ長さ', [['垂線をかいたときの幅', '正方形の辺は、どれと同じ長さかな？'], ['交われば、どんな幅でもよい', '辺の長さが、等しくならないね']]));
  w.hand('$AB$ の幅で、$A$ を中心に、垂線の上に点をとる', w.act([cut('d', A, [D], 'd')], { add: [pt('D', D, { dir: 160 })] }), { label: 'D をとる', desc: '垂線との交点を $D$ とする。$AD=AB$', why: Y.carryLen() });
  w.hand('同じ幅で、$B$ と $D$ を中心に弧をかく', w.act([cut('c1', B, [C], 'd'), cut('c2', D, [C], 'd')], { add: [pt('C', C, { dir: 40 })] }), { label: 'C をとる', desc: '2つの弧の交点を $C$ とする。$BC=DC=AB$' });
  w.group('辺を引く', '4つの頂点を結ぶ', '$A$、$B$、$C$、$D$ を順に結ぶ', choose('四角形 $ABCD$ が正方形といえるのは、なぜ？', '4つの辺が等しく、1つの角が $90°$ だから', [['4つの辺が等しいから（それだけで十分）', '4つの辺が等しいだけなら、つぶれたひし形かもしれないよ'], ['1つの角が $90°$ だから（それだけで十分）', '1つの角だけでは、ほかの形もできてしまうよ']]));
  w.hand('$B$ と $C$、$C$ と $D$ を結ぶ', w.show({ add: [area('ans', [A, B, C, D], 'e', { line: true, fill: 0.1 })], alt: '正方形ABCD' }), { label: '辺を引く', desc: '4つの辺は、どれも $AB$ と同じ幅でうつした長さ' });
  w.note([eq('AB', `BC=CD=DA=${cm(p.n)}`)], w.show({ add: [eqs('e1', A, B, 1, 'a'), eqs('e2', B, C, 1, 'a'), eqs('e3', C, D, 1, 'a'), eqs('e4', D, A, 1, 'a'), an('k', B, A, D, { right: true, pen: 'c' })], alt: '4つの辺が等しく、角は直角' }), { label: '長さをたしかめる', desc: '4つの辺が等しくて、$∠A=90°$', why: Y.squareWhy() });
  return w.done({ answer: '正方形 $ABCD$', check: 'コンパスで対角線 $AC$ と $BD$ の長さをくらべてみよう。正方形なら、同じ長さになる。', doneGoal: '正方形がかけた！' });
}
void round;
