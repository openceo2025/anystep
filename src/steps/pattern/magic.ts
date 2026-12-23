/* 数あて：「思った数に p をたして、q 倍して、s をひく」。文字の式にすると、もとの数の当て方が分かる。 */
import { tsu, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { at, boxAt as box, paper } from '../../figure/chart.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import { Q, qadd, qmul, type Rat } from '../../core/rational.ts';
import { nMx, pMx, sMx } from '../../math/num.ts';
import { chooseVal, lin, pl, steps } from './base.ts';

export interface Magic {
  p: number;
  q: number;
  s: number;
  R: number;
}
/** 思った数（青）と、たした数（橙）の帯。rows 段だけならべる。後の stage ほど、手が進む */
export function magicFig(m: Magic, stage: 0 | 1 | 2 | 3 | 4, end?: { sum: string; x?: string; bare?: boolean }): Scene {
  const c = m.p * m.q - m.s;
  const rows = stage < 2 ? 1 : Math.min(m.q, 4);
  const els: El[] = [];
  const x0 = 62,
    w = 120,
    v = 74,
    rh = 32;
  const H = Math.min(m.q, 4) * rh + 36;
  const cut = m.q > 4;
  for (let i = 0; i < rows; i++) {
    const y = 8 + i * rh;
    if (cut && i === 2) {
      els.push(txt('dots', at(x0 + w, y + 13), '"…"', { size: 20 }));
      continue;
    }
    els.push(box(`x${i}`, x0, y, w, 26, { pen: 'a', fill: 0.22 }), txt(`xt${i}`, at(x0 + w / 2, y + 13), stage === 0 ? '"思った数"' : (end?.x ?? 'x'), { pen: 'a', bold: true, size: 15 }));
    if (stage >= 1 && stage < 4) els.push(box(`p${i}`, x0 + w, y, v, 26, { pen: 'b', fill: 0.22 }), txt(`pt${i}`, at(x0 + w + v / 2, y + 13), `${m.p}`, { pen: 'b', bold: true, size: 15 }));
  }
  if (stage >= 2) els.push(txt('q', at(30, 8 + (rows * rh) / 2 - 3), `${/^[1-9]$/.test(`${m.q}`) ? `${m.q}"つ"` : `${m.q}"個"`}`, { size: 15, bold: true }));
  const yb = 8 + rows * rh + 12;
  if (stage === 3) els.push(txt('s', at(x0 + w + v / 2, yb), `${m.p * m.q}#e{-${m.s}}`, { size: 15, bold: true, pen: 'b' }));
  if (end) els.push(txt('u', at(x0 + w / 2, yb), `"合わせて "${end.sum}`, { size: 15, bold: true }));
  if (stage === 4 && !end?.bare) els.push(...(c === 0 ? [txt('s', at(x0 + w + v / 2, 8 + (rows * rh) / 2), '"のこり "0', { size: 15, pen: 'g' })] : [txt('s', at(x0 + w + v / 2 + 6, 8 + (rows * rh) / 2), `${sMx(c)}`, { size: 18, bold: true, pen: 'b' })]));
  return paper(els, H, stage === 0 ? '思った数を表す、1本の帯' : stage === 1 ? `思った数に ${m.p} をたした帯` : `思った数と ${m.p} の帯が ${tsu(`${m.q}`)}分${stage >= 3 ? `。そこから ${m.s} をひいたもの` : ''}`);
}

export function solveMagic(m: Magic): KitSolution {
  const { p, q, s, R } = m;
  const c = p * q - s,
    f = lin(q, c, 'x');
  const x: Rat = Q(R - c, q);
  const xt = nMx(x);
  const b = steps();
  b.start([], { label: '数あてのしくみ', desc: '思った数が分からなくても、文字で表せば、計算の式が書ける', goal: `答えの ${pl(R)} から、思った数を当てる`, fig: magicFig(m, 0) });
  b.group({
    label: '言われたとおりに式にする',
    goal: '思った数を x として、順番に式にする',
    desc: `$x$ に $${p}$ をたして、$${q}$ 倍して、$${s}$ をひく`,
    quiz: chooseVal(`$x$ に $${p}$ をたして、それを $${q}$ 倍した式は？`, `$${q}(x+${p})$`, [
      [`$${q}x+${p}$`, `$x$ だけを $${q}$ 倍していないかな。たした数も、いっしょに $${q}$ 倍するよ`],
      [`$x+${p}×${q}$`, `$${q}$ 倍するのは、たしたあとの数ぜんぶだよ`],
      [`$${p}(x+${q})$`, 'たす数と、かける数を見直そう'],
    ]),
  });
  b.step([ctr(`x+#b{${p}}`)], { label: `${p} をたす`, desc: `思った数を #a{$x$} とする。$${p}$ をたすと $x+${p}$`, fig: magicFig(m, 1), fresh: true });
  b.step([ctr(`${q}(x+#b{${p}})`)], {
    label: `${q} 倍する`,
    desc: `$x+${p}$ のまとまりが ${tsu(q)}。かっこに入れて、前に $${q}$ を書く`,
    fig: magicFig(m, 2),
    why: why('かっこをつけるのは、なぜ？', `**たしたあとの数ぜんぶ**を $${q}$ 倍するから。かっこが無いと、$x$ だけが $${q}$ 倍になってしまう。`, [
      { fig: magicFig(m, 2) },
      { lines: [ctr(`${q}×(1+${p})=${q * (1 + p)}`), ctr(`${q}×1+${p}=${q + p}`)], note: '思った数が 1 のとき。上はかっこがある式、下は無い式。答えがちがう' },
    ]),
  });
  b.step([ctr(`${q}(x+#b{${p}})#e{-${s}}`)], { label: `${s} をひく`, desc: `さいごに $${s}$ をひく`, fig: magicFig(m, 3) });
  b.group({
    label: '式を計算する',
    goal: 'かっこをはずして、短い式にする',
    desc: `計算すると、$${f}$ になる`,
    quiz: chooseVal(`$${q}(x+${p})-${s}$ を計算すると？`, `$${f}$`, [
      [`$${lin(q, p - s, 'x')}$`, `かっこの中の $${p}$ にも、$${q}$ をかけよう`],
      [`$${lin(q, p * q + s, 'x')}$`, `さいごは、$${s}$ をひくのだったね`],
      [`$${lin(1, c, 'x')}$`, `$x$ も、$${q}$ 倍するよ`],
      [`$${lin(q, p * q, 'x')}$`, `$${s}$ をひくのを、わすれていないかな`],
    ]),
  });
  b.step([ctr(`${q}x+#b{${p * q}}#e{-${s}}`)], { label: 'かっこをはずす', desc: `$${q}×x$ と $${q}×${p}$ になる`, why: why(`${q} を、両方にかけるのは？`, `$x+${p}$ が ${tsu(q)}あるから。**$x$ も ${tsu(q)}、$${p}$ も ${tsu(q)}**ある。`, [{ play: [magicFig(m, 1), magicFig(m, 2)], note: `#a{$x$ が ${tsu(q)}}、#b{$${p}$ が ${tsu(q)}}で $${p * q}$` }]) });
  b.step([ctr(f)], { label: '数をまとめる', desc: c === 0 ? `$${p * q}-${s}=0$。よけいな数が消えて、$${lin(q, 0, 'x')}$ だけがのこる` : `$${p * q}-${s}=${c}$`, fig: magicFig(m, 4) });
  /* しくみ */
  b.add([eq(f, `${R}`)], {
    label: '答えとつなぐ',
    goal: '計算の結果と、言われた答えを ＝ でつなぐ',
    desc: `どんな数を思っても、答えは $${f}$ になる。それが $${R}$`,
    fig: magicFig(m, 4, { sum: `${R}`, bare: c === 0 }),
    fresh: true,
    quiz: chooseVal('答えから、思った数を当てるには？', c === 0 ? `答えを $${q}$ でわる` : c > 0 ? `答えから $${c}$ をひいて、$${q}$ でわる` : `答えに $${-c}$ をたして、$${q}$ でわる`, [
      c !== 0 ? [`答えを $${q}$ でわる`, `$${f}$ には、$${q}x$ のほかにも数があるよ`] : [`答えから $${q}$ をひく`, `$${f}$ は $${q}×x$。もとにもどす計算は？`],
      c > 0 ? [`答えに $${c}$ をたして、$${q}$ でわる`, `$${sMx(c)}$ をなくすには、どうすればよいかな`] : c < 0 ? [`答えから $${-c}$ をひいて、$${q}$ でわる`, `$${sMx(c)}$ をなくすには、どうすればよいかな`] : [`答えに $${q}$ をかける`, 'もとにもどすには、逆の計算をしよう'],
      [`答えから $${p}$ をひく`, 'たしたあとに、かけ算もしているよ'],
    ]),
    why: why('どんな数を思っても、当てられるのは？', '思った数がいくつでも、答えは**いつも同じ形の式**になるから。逆の計算をすれば、もとの数にもどる。', [
      { lines: [1, 2, 5].map((k) => ctr(`${k}" を思うと  "${q}×${k}${c ? sMx(c) : ''}=${q * k + c}`)), note: `答えから、逆に ${c === 0 ? '' : c > 0 ? `$${c}$ をひいて、` : `$${-c}$ をたして、`}$${q}$ でわると、もとの数にもどる` },
      { text: 'いくつか試すだけでは「いつも」とは言えない。文字を使うと、**ぜんぶの数を、いっぺんに説明**できる。' },
    ]),
  });
  b.group({
    label: '思った数を求める',
    goal: '逆の計算をして、x にもどす',
    desc: `$x=${xt}$`,
    quiz: chooseVal('思った数は？', `$${xt}$`, [
      /* 答えが整数のときは、分数のまちがいは出さない（見ただけで、ちがうと分かってしまう） */
      c !== 0 && (R % q === 0 || x.d !== 1) && [`$${nMx(Q(R, q))}$`, `わる前に、$${Math.abs(c)}$ を${c > 0 ? 'ひこう' : 'たそう'}`],
      c !== 0 && ((R + c) % q === 0 || x.d !== 1) && [`$${nMx(Q(R + c, q))}$`, `$${sMx(c)}$ をなくすには、ひくのかな、たすのかな`],
      [`$${nMx(Q(R - c))}$`, `まだ $${q}x$ の値だよ。$x$ は、その中の1つ分`],
      [`$${nMx(qadd(x, Q(1)))}$`, 'はじめから計算して、答えと合うか確かめよう'],
      [`$${nMx(qadd(x, Q(-1)))}$`, 'はじめから計算して、答えと合うか確かめよう'],
    ]),
  });
  if (c !== 0) {
    b.step([eq(`${q}x`, `${nMx(R)}#e{${sMx(-c)}}`)], { label: c > 0 ? `両辺から ${c} をひく` : `両辺に ${-c} をたす`, desc: `左の $${sMx(c)}$ をなくすために、両辺に同じことをする`, fig: magicFig(m, 4, { sum: `${R}${sMx(-c)}`, bare: true }) });
    b.step([eq(`${q}x`, nMx(R - c))], { label: '右を計算する', desc: `$${nMx(R)}${sMx(-c)}=${nMx(R - c)}$`, fig: magicFig(m, 4, { sum: `${R - c}`, bare: true }) });
  }
  b.step([eq('x', x.d === 1 ? xt : `${xt}`)], {
    label: `両辺を ${q} でわる`,
    desc: x.d === 1 ? `$${pMx(R - c).replace(/^\((.*)\)$/, '$1')}÷${q}=${xt}$` : `$${nMx(R - c)}÷${q}$ はわり切れないので、分数になる`,
    ...(x.d === 1 ? { fig: magicFig(m, 4, { sum: `${R - c}`, x: xt, bare: true }) } : {}),
    why: why('逆の順番に、もどすのは？', 'さいごにしたことから、順にもどすと、はじめの数にもどる。くつをはいて、くつひもを結んだら、ぬぐときは**ひもから**ほどくのと同じ。', [{ lines: [ctr(`x"  →  ×"${q}"  →  "${c === 0 ? '' : `${sMx(c)}"  →  "`}${R}`), ctr(`${R}"  →  "${c === 0 ? '' : `${sMx(-c)}"  →  "`}"÷"${q}"  →  "x`)], note: '下の行は、上の行を右から逆にたどったもの' }]),
  });
  const s1 = qadd(x, Q(p)),
    s2 = qmul(s1, Q(q));
  return b.done({
    answer: `思った数は $${xt}$`,
    check: `$${xt}$ に $${p}$ をたして $${nMx(s1)}$、$${q}$ 倍して $${nMx(s2)}$、$${s}$ をひいて $${R}$。言われた答えと合う！${x.d !== 1 ? '（思った数が整数のはずなら、とちゅうの計算を見直そう）' : ''}`,
    doneGoal: '思った数を当てられた！',
  });
}
