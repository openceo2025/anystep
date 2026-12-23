/* 正四角柱（直方体）の上に、正四角錐をのせた立体（家のような形）。図と途中式。
 *
 * 円柱＋円錐（scomp.ts）と考え方は同じだが、面が平らなので、図も側面積の求め方もちがう。だから、べつのファイルにした。
 *   体積 … 柱と錐に分けて、たす　　表面積 … 外から見える面（底面1つ・長方形4つ・三角形4つ）だけをたす */
import { why } from '../../kit/build.ts';
import { chooseVal } from '../../kit/value.ts';
import { cancel, choose, eq, Fm, half, qadd, qdiv, qmul, qnum, sq, THIRD, Q, type Builder, type Of } from './base.ts';
import { add3, beside, CAM3, clamp, dim, fit, prism, pyramid, seg, solidEls, txt, view3, type El, type P2, type P3, type Scene, type Solid } from './figs.ts';
import type { Out } from './scone.ts';
import { whyHeight, whySplit, whyThird } from './whys.ts';

/* ---- 図 ---- */

/** 塗る所。base 底面、wall 長方形4つ、roof 三角形4つ、join くっついている正方形 */
type Hi = 'base' | 'wall' | 'roof' | 'join' | 'all';
interface FigO {
  /** 柱と錐を、上下にはなす */
  split?: boolean;
  hi?: Hi;
  /** 柱・錐の中に書く体積 */
  v1?: string;
  v2?: string;
}
const NAME = '正四角柱の上に、正四角錐をのせた立体';
const B: P2[] = [[-2, -2], [2, -2], [2, 2], [-2, 2]];

function houseFig(p: Of<'house'>, f: Fm, o: FigO = {}): Scene {
  /* 1辺を 4 として、高さも本当の割合でかく。細長すぎる・平たすぎるときだけ、形をそろえる */
  const r = 4 / qnum(p.a),
    H = clamp(qnum(p.h) * r, 1.5, 6),
    T = clamp((p.t ? qnum(p.t) : Math.sqrt(Math.max(0, qnum(p.l!) ** 2 - qnum(p.a) ** 2 / 4))) * r, 1.3, 6);
  const gap = o.split ? 1.7 : 0;
  const at = (q: P3): P2 => view3(q, CAM3);
  const cam = CAM3,
    z = H + gap;
  const els: El[] = [];
  const hi = o.hi;
  const pr = prism(B, H);
  const paint = (on: boolean, pen: 'a' | 'b' | 'd' | 'e', fill = 0.32): { pen: 'a' | 'b' | 'd' | 'e'; fill: number } | undefined => (on ? { pen, fill } : undefined);
  const faces = (list: (readonly [number, ReturnType<typeof paint>])[]): Record<number, { pen: 'a' | 'b' | 'd' | 'e'; fill: number }> => Object.fromEntries(list.filter((x) => x[1])) as Record<number, { pen: 'a' | 'b' | 'd' | 'e'; fill: number }>;
  if (o.split) {
    const py = pyramid(B, [0, 0, T]);
    const up: Solid = { v: py.v.map((v) => add3(v, [0, 0, z])), f: py.f };
    els.push(...solidEls('q', pr, { cam, fill: 0.04, faces: faces([[0, undefined], [1, paint(hi === 'join', 'e', 0.4)], ...[2, 3, 4, 5].map((i) => [i, paint(hi !== 'join', 'a', 0.16)] as const)]) }));
    els.push(...solidEls('y', up, { cam, fill: 0.04, faces: faces([[0, paint(hi === 'join', 'e', 0.4)], ...[1, 2, 3, 4].map((i) => [i, paint(hi !== 'join', 'd', 0.16)] as const)]) }));
  } else {
    /* くっついた立体は、1つの多面体としてかく。べつべつにかくと、くっついた所の、うしろの辺が実線になってしまう */
    const s: Solid = {
      v: [...pr.v, [0, 0, H + T]],
      f: [pr.f[0], ...pr.f.slice(2), ...[0, 1, 2, 3].map((i) => [4 + i, 4 + ((i + 1) % 4), 8])],
    };
    const all = hi === 'all';
    els.push(...solidEls('w', s, { cam, fill: 0.05, faces: faces([[0, paint(hi === 'base' || all, 'b')], ...[1, 2, 3, 4].map((i) => [i, paint(hi === 'wall' || all, 'a', 0.24)] as const), ...[5, 6, 7, 8].map((i) => [i, paint(hi === 'roof' || all, 'd', 0.24)] as const)]) }));
  }
  /* 長さの文字 */
  els.push(beside('at', at([-2, -2, 0]), at([2, -2, 0]), f.u(p.a), -14, { pen: 'b' }));
  els.push(dim('hd', at([-2, -2, 0]), at([-2, -2, H]), f.u(p.h), { pen: 'c', off: 17 }));
  const tip = at([0, 0, z + T]);
  if (p.t && hi !== 'roof') {
    const o0 = at([0, 0, z]);
    els.push(seg('tl', tip, o0, { pen: 'c', dash: true, w: 1.8 }), txt('tt', [o0[0], o0[1] + (tip[1] - o0[1]) * 0.42], f.u(p.t), { pen: 'c', dx: 24, box: true }));
  }
  if (p.l && p.w === 's' && (hi === 'roof' || !hi || !p.t)) {
    const m = at([0, -2, z]);
    els.push(seg('ll', tip, m, { pen: 'd', w: 2.4 }), beside('lt', tip, m, f.u(p.l), -20, { pen: 'd', at: 0.68, box: true }));
  }
  if (o.v1) els.push(txt('v1', at([0, -2, H / 2]), o.v1, { pen: 'a', bold: true, box: true, size: 15 }));
  if (o.v2) {
    /* 錐の中はせまいので、右の外に書く */
    els.push(txt('v2', at([2, 0, z + T * 0.8]), o.v2, { pen: 'd', bold: true, size: 15, anchor: 'l', dx: 12 }));
  }
  return fit(els, o.split ? `${NAME}を、上と下に分けた図` : `${NAME}の見取図`, { maxH: 224 });
}

/* ---- 途中式 ---- */

export function solveHouse(b: Builder, p: Of<'house'>, f: Fm): Out {
  const { a, h, t, l } = p,
    n = f.n,
    S = sq(a),
    A = n(a),
    sN = n(S);
  const fig = (o: FigO = {}): Scene => houseFig(p, f, o);
  b.start([], {
    label: '問題の図',
    desc: `下は、#b{底面}が1辺 $${A}$ cm の#a{正四角柱}。上は、底面がぴったり重なる#d{正四角錐}`,
    goal: `立体の${p.w === 'v' ? '体積' : '表面積'}を求める`,
    fig: fig(),
  });

  if (p.w === 'v') {
    const V1 = qmul(S, h),
      V2 = qmul(qmul(S, t!), THIRD),
      V = qadd(V1, V2);
    const u1 = f.u(V1, 'cm3'),
      u2 = f.u(V2, 'cm3');
    b.add(eq('体積', '#a{正四角柱}+#d{正四角錐}'), {
      label: '2つの立体に分ける',
      goal: '公式の使える形に、分ける',
      desc: '#a{柱}と#d{錐}に分けると、どちらも公式で求められる',
      fig: fig({ split: true }),
      why: whySplit([fig(), fig({ split: true })], false, '正四角柱', '正四角錐'),
      quiz: choose('この立体の体積は、どうやって求める？', '#a{正四角柱} ＋ #d{正四角錐}', [
        ['#a{正四角柱} − #d{正四角錐}', 'くりぬいた形ではないよ。上にのっているよ'],
        ['底面積 × 全体の高さ', '上のほうは、だんだん細くなっているよ'],
        ['[1/3] × 底面積 × 全体の高さ'.replace('[1/3]', '$[1/3]$'), '下のほうは、とがっていないよ。柱の形だよ'],
      ]),
    });
    b.group({
      label: '柱の体積を求める',
      goal: '#a{正四角柱}の体積を求める',
      desc: `$${sN}×${n(h)}=${n(V1)}$ だから、$${u1}$`,
      quiz: chooseVal('#a{正四角柱}の体積の式は、どれ？', `$${A}×${A}×${n(h)}$`, [
        [`$${A}×${A}×(${n(h)}+${n(t!)})$`, `柱の高さは、どこからどこまでかな。上の錐は入れないよ`],
        [`$[1/3]×${A}×${A}×${n(h)}$`, '$[1/3]$ をかけるのは、錐のときだよ'],
        [`$${A}×4×${n(h)}$`, `$${A}×4$ は、底面のまわりの長さだよ`],
      ]),
    });
    b.step(eq('#b{底面積}', `${A}×${A}=#b{${sN}}`), { label: '底面積を求める', desc: `1辺 $${A}$ cm の正方形。この面積は、錐でも使う`, fresh: true });
    b.step(eq('#a{正四角柱}', `#b{${sN}}×#c{${n(h)}}=#a{${n(V1)}}`), { label: '底面積×高さ', desc: `柱の高さは $${n(h)}$ cm`, fresh: true, fig: fig({ split: true, v1: u1 }) });
    b.group({
      label: '錐の体積を求める',
      goal: '#d{正四角錐}の体積を求める',
      desc: `同じ底面で、高さ $${n(t!)}$ cm の錐。$${u2}$`,
      quiz: chooseVal('#d{正四角錐}の体積の式は、どれ？', `$[1/3]×${sN}×${n(t!)}$`, [
        [`$${sN}×${n(t!)}$`, 'それは、柱の体積の式だよ。錐は、上がとがっているよ'],
        [`$[1/2]×${sN}×${n(t!)}$`, '柱の半分より、もっと小さいよ'],
        [`$[1/3]×${sN}×(${n(h)}+${n(t!)})$`, '錐の高さは、頂点から、錐の底面までだよ'],
        [`$[1/3]×${A}×${n(t!)}$`, '底面の1辺ではなくて、底面積をかけるよ'],
      ]),
    });
    b.step(eq('#d{正四角錐}', `[1/3]×#b{${sN}}×#c{${n(t!)}}`), { label: '錐の体積の式を書く', desc: '錐だから、$[1/3]×$底面積$×$高さ', fresh: true, why: whyThird('pyr', f.u(qmul(S, t!), 'cm3')) });
    const cut = cancel(3, [{ v: S, pen: 'b' }, { v: t!, pen: 'c' }], f);
    if (cut) b.step(eq('#d{正四角錐}', cut), { label: '約分する', desc: '分母の 3 と、かける数を約分する' });
    b.step(eq('#d{正四角錐}', `#d{${n(V2)}}`), { label: '計算する', desc: `だから、正四角錐の体積は $${u2}$`, fig: fig({ split: true, v1: u1, v2: u2 }) });
    b.add(eq('体積', `#a{${n(V1)}}+#d{${n(V2)}}=#e{${f.u(V, 'cm3')}}`), {
      label: 'たして単位をつける',
      goal: '2つの体積をたす',
      desc: `体積だから、単位は cm³`,
      fresh: true,
      fig: fig({ v1: u1, v2: u2 }),
      quiz: chooseVal('立体の体積は、どれ？', `$${f.u(V, 'cm3')}$`, [
        [`$${f.u(qadd(V1, qmul(S, t!)), 'cm3')}$`, '錐の体積に、$[1/3]$ をかけたかな'],
        [`$${u1}$`, 'それは、下の柱だけの体積だよ'],
        [`$${u2}$`, 'それは、上の錐だけの体積だよ'],
      ]),
    });
    const third = qdiv(t!, Q(3)),
      tall = qadd(h, third);
    return {
      answer: `$${f.u(V, 'cm3')}$`,
      check: `錐は、高さが $[1/3]$ の柱と同じ体積。高さ $${n(t!)}$ cm の錐を、高さ $${n(third)}$ cm の柱とみると、全体は高さ $${n(tall)}$ cm の柱。$${sN}×${n(tall)}=${n(V)}$ で、同じになった`,
      doneGoal: '体積が求められた！',
    };
  }

  /* ---- 表面積 ---- */
  const W1 = qmul(a, h),
    W = qmul(W1, Q(4)),
    R1 = half(qmul(a, l!)),
    R = qmul(R1, Q(4)),
    T = qadd(qadd(S, W), R);
  b.add(eq('表面積', '#b{底面積}+#a{長方形4つ}+#d{三角形4つ}'), {
    label: '外から見える面を調べる',
    goal: '外がわに、どんな面があるかを調べる',
    desc: '下の#b{正方形}が1つ、まわりの#a{長方形}が4つ、上の#d{三角形}が4つ',
    fig: fig({ hi: 'all' }),
    why: why('くっついている面は、なぜ入れないの？', '表面積は、**外からさわれる面**だけの合計。くっついている面は、中にかくれている。', [{ play: [fig({ split: true, hi: 'join' }), fig({ hi: 'all' })], note: '#e{赤い正方形}が、くっついている面。のせると、外からは見えなくなる' }], '1つずつの表面積を求めてからたすと、この面を2回よけいに数えてしまう。'),
    quiz: choose('表面積に入れる正方形の面は、いくつ？', '1つ（いちばん下の面）', [
      ['2つ（柱の、下の面と上の面）', '柱の上の面は、錐がのっていて見えないよ'],
      ['3つ（柱の2つと、錐の底面）', 'くっついている面は、外からさわれるかな'],
      ['入れない', 'いちばん下の面も、外がわの面だよ'],
    ]),
  });
  b.add(eq('#b{底面積}', `${A}×${A}=#b{${sN}}`), { label: '底面積を求める', goal: '下の#b{正方形}の面積を求める', desc: `1辺 $${A}$ cm の正方形`, fresh: true, fig: fig({ hi: 'base' }) });
  b.group({
    label: '長方形4つ分を求める',
    goal: '柱の側面の、#a{長方形}4つの面積を求める',
    desc: `$${n(W1)}×4=${n(W)}$ だから、$${f.u(W, 'cm2')}$`,
    quiz: chooseVal('#a{長方形4つ}の面積の式は、どれ？', `$${A}×${n(h)}×4$`, [
      [`$${A}×${n(h)}$`, 'それは、長方形1つ分だよ'],
      [`$${A}×${n(h)}×2$`, '前と後ろ、左と右。長方形はいくつあるかな'],
      [`$${A}×${A}×4$`, '長方形のたては、柱の高さだよ'],
    ]),
  });
  b.step(eq('#a{長方形4つ}', `${A}×#c{${n(h)}}×4`), { label: '式を書く', desc: `1つは、横 $${A}$ cm、たて $${n(h)}$ cm。それが4つ`, fresh: true, fig: fig({ hi: 'wall' }), why: why('なぜ、4をかけるだけでいいの？', '底面が**正方形**だから、横の長さは4つとも同じ。たても、どれも柱の高さで同じ。だから、4つの長方形は**合同**になる。', [{ fig: fig({ hi: 'wall' }), note: '見えているのは2つ。うしろにも、同じ長方形が2つある' }, { lines: [eq('1つ', `${A}×${n(h)}=${n(W1)}`), eq('4つ', `${n(W1)}×4=${n(W)}`)], note: `横につなげて、横 $${A}×4=${n(qmul(a, Q(4)))}$ cm の大きな長方形とみても、同じ答えになる` }], '底面が長方形（横とおくの長さがちがう）のときは、2つずつ分けて求める。') });
  b.step(eq('#a{長方形4つ}', `#a{${n(W)}}`), { label: '計算する', desc: `$${A}×${n(h)}=${n(W1)}$、$${n(W1)}×4=${n(W)}$` });
  b.group({
    label: '三角形4つ分を求める',
    goal: '錐の側面の、#d{三角形}4つの面積を求める',
    desc: `$${n(R1)}×4=${n(R)}$ だから、$${f.u(R, 'cm2')}$`,
    quiz: chooseVal('#d{三角形4つ}の面積の式は、どれ？', `$[1/2]×${A}×${n(l!)}×4$`, [
      [`$${A}×${n(l!)}×4$`, '三角形の面積は、底辺×高さの半分だよ'],
      [`$[1/2]×${A}×${n(l!)}$`, 'それは、三角形1つ分だよ'],
      t ? [`$[1/2]×${A}×${n(t)}×4$`, '使うのは、ななめの面にそった高さだよ'] : null,
      [`$[1/3]×${A}×${n(l!)}×4$`, '$[1/3]$ をかけるのは、錐の体積だよ'],
    ]),
  });
  b.step(eq('#d{三角形4つ}', `[1/2]×${A}×#d{${n(l!)}}×4`), {
    label: '式を書く',
    desc: `1つは、底辺 $${A}$ cm、高さ $${n(l!)}$ cm。それが4つ`,
    fresh: true,
    fig: fig({ hi: 'roof' }),
    why: t ? whyHeight(f, t, l, fig(), true) : why('三角形の高さは、どこの長さ？', '**ななめの面にそって**、頂点から底辺へ垂直にはかった長さ。立体の高さ（まっすぐ下にはかった長さ）とは、ちがう。', [{ fig: fig({ hi: 'roof' }), note: `#d{紫の線}が、三角形の高さ $${n(l!)}$ cm` }]),
  });
  b.step(eq('#d{三角形4つ}', `#d{${n(R)}}`), { label: '計算する', desc: `$[1/2]×${A}×${n(l!)}=${n(R1)}$、$${n(R1)}×4=${n(R)}$` });
  b.add(eq('表面積', `#b{${sN}}+#a{${n(W)}}+#d{${n(R)}}=#e{${f.u(T, 'cm2')}}`), {
    label: 'たして単位をつける',
    goal: '外がわの面を、ぜんぶたす',
    desc: '面積だから、単位は cm²',
    fresh: true,
    fig: fig({ hi: 'all' }),
    quiz: chooseVal('表面積は、どれ？', `$${f.u(T, 'cm2')}$`, [
      [`$${f.u(qadd(T, qmul(S, Q(2))), 'cm2')}$`, 'くっついている面を、2回たしていないかな'],
      [`$${f.u(qadd(W, R), 'cm2')}$`, 'いちばん下の正方形も、外がわの面だよ'],
      [`$${f.u(qadd(T, S), 'cm2')}$`, '柱の上の面は、外から見えるかな'],
    ]),
  });
  const one = qadd(W1, R1);
  return {
    answer: `$${f.u(T, 'cm2')}$`,
    check: `正面から見える面は、長方形と三角形で $${n(W1)}+${n(R1)}=${n(one)}$。同じ面が4方向にあるから、$${n(one)}×4+${sN}=${n(T)}$ で、同じになった`,
    doneGoal: '表面積が求められた！',
  };
}
