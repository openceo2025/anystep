/* 比例の式に、値を入れて計算する。
 *   val … y＝ax で、x から y を、y から x を求める（グラフの上の点の、もう一方の座標も、これと同じ計算）
 * 図は「x の箱に a をかけると、y の箱になる」。y から x へは、矢印を逆向きにたどるので、a でわる。
 * まだ座標を習っていないレベル1でも読める図にしてある。 */
import { Q, Q1, qadd, qdecPlaces, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, boxAt, paper } from '../../figure/chart.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';
import { alt, checkSize, flat, flatPro, isDec, nOf, proMx, proPen, rCoef, subMx, yAt, type Mod, type Pro } from './core.ts';

interface Val {
  k: 'val';
  l: Pro;
  /** 分かっているほう */
  give: 'x' | 'y';
  q: Rat;
}

/** x の箱と y の箱。null は、まだ分からない（？）。back は、y から x へもどる矢印も出す */
function boxes(l: Pro, x: string | null, y: string | null, o: { go?: boolean; back?: boolean } = {}): Scene {
  const a = pMx(l.a, l.dec),
    H = 168,
    cy = 88,
    [w, h] = [84, 58],
    [L, R] = [50, 277];
  const box = (id: string, cx: number, v: string | null, pen: Pen): El[] => [
    boxAt(`b${id}`, cx - w / 2, cy - h / 2, w, h, { pen: v === null ? 'g' : pen, fill: v === null ? 0.05 : 0.2, w: v === null ? 1.4 : 2.2 }),
    txt(`t${id}`, at(cx, cy), v ?? '"？"', { size: 19, bold: true, pen: v === null ? 'g' : pen }),
    txt(`h${id}`, at(cx, cy - h / 2 - 16), id, { size: 17, bold: true, pen }),
  ];
  const arrow = (id: string, y0: number, from: number, to: number, v: string, on: boolean, dy: number): El[] => [
    seg(id, at(from, y0), at(to, y0), { ends: '>', w: on ? 3.4 : 2.2, pen: 'd', o: on ? 1 : 0.4 }),
    txt(`${id}t`, at((L + R) / 2, y0 + dy), v, { size: 16, bold: true, pen: 'd', o: on ? 1 : 0.45 }),
  ];
  const els = [
    ...box('x', L, x, 'b'),
    ...box('y', R, y, 'c'),
    ...arrow('go', cy - 11, L + w / 2 + 6, R - w / 2 - 6, `×${a}`, !!o.go, -22),
    ...(o.back ? arrow('bk', cy + 13, R - w / 2 - 6, L + w / 2 + 6, `÷${a}`, true, 23) : []),
  ];
  const say = (v: string | null): string => (v === null ? 'まだ分からない' : alt(v));
  return paper(els, H, `x の箱は ${say(x)}、y の箱は ${say(y)}。x に ${alt(nOf(l, l.a))} をかけると y になる${o.back ? '。y を同じ数でわると、x にもどる' : ''}`);
}

/** 色ペンをはずした記法（選択肢に書くため） */
const bare = (s: string): string => s.replace(/#[a-g]\{([^{}]*)\}/g, '$1');

function whyPut(l: Pro, x: Rat): Why {
  const show = [1, 2].map((k) => Q(k * l.a.d)).filter((q) => !qeq(q, x));
  return why('なぜ、x の所に数を入れていいの？', '$x$ は、いろいろな数の代わりをしている文字。$x$ が決まれば、その数に置きかえて計算できる。', [
    { lines: [...show, x].map((q) => ctr(`x=#b{${nOf(l, q)}}" なら "y=${bare(subMx(l, q)) === nOf(l, yAt(l, q)) ? '' : `${subMx(l, q)}=`}#c{${nOf(l, yAt(l, q))}}`)), note: 'どの $x$ でも、同じ数をかけるだけ' },
  ], x.n < 0 && !qeq(l.a, Q1) ? '負の数を入れるときは、（ ）をつけると、符号をまちがえにくい。' : undefined);
}

function solveVal(p: Val): KitSolution {
  const { l, give, q } = p,
    b = steps(),
    N = (v: Rat | number): string => nOf(l, v),
    one = qeq(l.a, Q1),
    minus = qeq(l.a, Q(-1));
  if (give === 'x') {
    const y = yAt(l, q),
      put = bare(subMx(l, q));
    b.start(eq('y', proPen(l)), {
      label: '問題の式',
      goal: `$x=${N(q)}$ のときの $y$ の値を求める`,
      desc: one ? '$y$ は、$x$ と同じ数になる' : `$${proPen(l)}$ は「$#d{${N(l.a)}}×#b{x}$」のこと。$x$ に $#d{${N(l.a)}}$ をかけると $y$ になる`,
      fig: boxes(l, null, null),
    });
    /* y＝x・y＝−x は、入れただけで答えになることがある。そのときは1手にまとめる */
    const quick = put === N(y);
    const quizY = choose(`$x=${N(q)}$ のとき、$y$ の値は？`, `$y=${N(y)}$`, [
      y.n !== 0 && [`$y=${N(qneg(y))}$`, '符号のきまりを、たしかめよう'],
      q.n === 0 && [`$y=${N(l.a)}$`, '$0$ をかけると、いくつになるかな'],
      [`$y=${N(qadd(l.a, q))}$`, '$ax$ は「$a$ かける $x$」。たし算ではないよ'],
      !one && !minus && qdiv(q, l.a).d < 30 && [`$y=${N(qdiv(q, l.a))}$`, 'わるのではなく、かけるよ'],
      [`$y=${N(qmul(yAt(l, q), Q(2)))}$`, 'かけ算を、もう一度たしかめよう'],
    ]);
    b.add(eq('y', quick ? `#c{${N(y)}}` : subMx(l, q)), {
      label: 'xに値を入れる',
      goal: '式の $x$ を、分かっている数に置きかえる',
      desc: `$x$ の所に $#b{${N(q)}}$ を入れる${q.n < 0 && !one ? '。負の数には（ ）をつける' : ''}`,
      fig: boxes(l, N(q), quick ? N(y) : null, { go: true }),
      why: whyPut(l, q),
      quiz: quick
        ? quizY
        : choose(`$y=${proMx(l)}$ に $x=${N(q)}$ を入れると、どれ？`, `$y=${put}$`, [
            !minus && l.a.d === 1 && !l.dec && q.n > 0 && q.d === 1 && [`$y=${N(l.a)}${N(q)}$`, `$${proMx(l)}$ には、× がかくれているよ`],
            [`$${N(q)}=${proMx(l)}$`, 'それは、$y$ のほうに入れた式だよ'],
            q.n < 0 && [`$y=${bare(subMx(l, qneg(q)))}$`, '$x$ の符号も、そのまま入れよう'],
            [`$y=${N(l.a)}+${pMx(q, l.dec)}$`, '$ax$ は「$a$ かける $x$」のことだよ'],
          ]),
    });
    if (!quick) {
      const sign = !q.n ? 'どんな数に $0$ をかけても $0$' : l.a.n < 0 && q.n < 0 ? '負の数×負の数は、正の数になる' : l.a.n < 0 !== q.n < 0 ? '負の数と正の数をかけると、負の数になる' : 'かけ算をする';
      b.add(eq('y', `#c{${N(y)}}`), { label: '計算する', goal: '$y$ の値を求める', desc: `${sign}。$${put}=#c{${N(y)}}$`, fig: boxes(l, N(q), N(y), { go: true }), quiz: quizY });
    }
    return b.done({
      answer: `$y=${N(y)}$`,
      check: q.n ? `$y÷x$ を計算すると、$${N(y)}÷${pMx(q, l.dec)}=${N(l.a)}$。比例定数と同じ！` : '比例では、$x=0$ のとき、いつも $y=0$。合っている！',
      doneGoal: '$y$ の値が分かった！',
    });
  }
  /* y から x */
  const x = qdiv(q, l.a),
    frac = l.a.d !== 1 && !l.dec;
  b.start(eq('y', proPen(l)), {
    label: '問題の式',
    goal: `$y=${N(q)}$ となる $x$ の値を求める`,
    desc: `分かっているのは $y$ のほう。$x$ はまだ分からない`,
    fig: boxes(l, null, null),
  });
  b.add(eq(`#c{${N(q)}}`, proPen(l)), {
    label: 'yに値を入れる',
    goal: '式の $y$ を、分かっている数に置きかえる',
    desc: `$y$ の所に $#c{${N(q)}}$ を入れる`,
    fig: boxes(l, null, N(q), { go: true }),
    why: why('$x$ と $y$、どちらに入れるの？', `「$y=${N(q)}$」とあるので、分かっているのは $y$ **のほう**。$y$ に入れて、残った $x$ を求める。`, [{ lines: [eq('#c{y}', proPen(l)), eq(`#c{${N(q)}}`, proPen(l))], note: '問題の文の「$x=$」「$y=$」を、よく見て入れよう' }]),
    quiz: choose(`$y=${proMx(l)}$ に $y=${N(q)}$ を入れると、どれ？`, `$${N(q)}=${proMx(l)}$`, [
      [`$y=${bare(subMx(l, q))}$`, `$${N(q)}$ は $y$ の値だよ。$x$ に入れていないかな`],
      q.n !== 0 && [`$${N(qneg(q))}=${proMx(l)}$`, '符号も、そのまま入れよう'],
      [`$${N(q)}=${N(l.a)}+x$`, '$ax$ は「$a$ かける $x$」のことだよ'],
    ]),
  });
  b.group({
    label: 'x の値を求める',
    goal: '矢印を逆にたどって、$x$ にもどる',
    desc: one ? `$x=#b{${N(x)}}$` : `$x$ に $#d{${N(l.a)}}$ をかけて $#c{${N(q)}}$ になった。逆に $#d{${N(l.a)}}$ でわると、$x=#b{${N(x)}}$`,
    quiz: choose(`$y=${N(q)}$ となる $x$ の値は？`, `$x=${N(x)}$`, [
      !one && !minus && [`$x=${N(yAt(l, q))}$`, 'もう一度かけていないかな。逆向きに考えよう'],
      x.n !== 0 && [`$x=${N(qneg(x))}$`, '符号を、たしかめよう'],
      q.n !== 0 && !one && !minus && Math.abs(q.n) < 60 && [`$x=${nMx(qdiv(l.a, q))}$`, 'わる向きが逆だよ。$x$ にかかっている数でわろう'],
      [`$x=${N(qadd(q, qneg(l.a)))}$`, 'ひくのではなく、わるよ'],
      [`$x=${N(qadd(x, Q1))}$`, 'わり算を、もう一度たしかめよう'],
    ]),
  });
  if (!one) {
    b.step(eq(minus ? '-x' : `#d{${N(l.a)}}x`, `#c{${N(q)}}`), { label: '左右を入れかえる', desc: '求める $x$ を左に書く' });
    if (!minus) {
      b.step(eq('x', `#c{${N(q)}}÷#d{${pMx(l.a, l.dec)}}`), {
        label: '両辺を、同じ数でわる',
        desc: `両辺を $${N(l.a)}$ でわる`,
        fig: boxes(l, null, N(q), { back: true }),
        why: why('なぜ、わり算をするの？', `$x$ に $#d{${N(l.a)}}$ を**かけたら** $y$ になった。もとの $x$ にもどすには、同じ数で**わる**。`, [{ play: [boxes(l, N(x), null, { go: true }), boxes(l, N(x), N(q), { go: true }), boxes(l, N(x), N(q), { back: true })], note: '行きは「かける」、帰りは「わる」', ms: 900 }]),
      });
      if (frac) b.step(eq('x', `#c{${N(q)}}×#d{${pMx(qdiv(Q1, l.a))}}`), { label: '逆数をかける', desc: `$${N(l.a)}$ でわることは、$${N(qdiv(Q1, l.a))}$ をかけることと同じ` });
    }
  }
  b.step(eq('x', `#b{${N(x)}}`), { label: 'x の値', desc: one ? `$y=x$ なので、$x$ も $${N(q)}$` : minus ? '両辺の符号を変える' : `計算すると、$x=${N(x)}$`, fig: boxes(l, N(x), N(q), one ? { go: true } : { back: true }) });
  return b.done({
    answer: `$x=${N(x)}$`,
    check: `$x=${N(x)}$ を式にもどすと、$y=${bare(subMx(l, x)) === N(q) ? '' : `${bare(subMx(l, x))}=`}${N(q)}$。問題の $y$ と同じ！`,
    doneGoal: '$x$ の値が分かった！',
  });
}

const readVal: Mod<Val>['read'] = (v) => {
  let l = rCoef(v.f[0], 'x の前の数', 200, 10);
  const give = rOpt(v, 0, ['x', 'y']);
  if (!v.f[1].length) throw new UserError(`「${give}＝」のあとの数を入れてください`);
  const q = rNum(v.f[1], `${give} の値`);
  checkSize(`${give} の値`, q, 1000, 12);
  const r = give === 'x' ? yAt(l, q) : qdiv(q, l.a);
  l = { ...l, dec: isDec(...v.f) && [l.a, q, r].every((t) => qdecPlaces(t) >= 0 && qdecPlaces(t) <= 3) };
  if (r.d > 60 || (!l.dec && (l.a.d > 12 || q.d > 12))) throw new UserError('答えが、こまかい分数になります。もう少しきりのよい数にしてください');
  if (Math.abs(qnum(r)) > 20000) throw new UserError('答えが大きすぎます。もう少し小さい数にしてください');
  return { k: 'val', l, give, q };
};
export const valMod: Mod<Val> = {
  kind: {
    k: 'val',
    name: '値を入れて計算',
    group: '関数と比例の式',
    sub: 'xからy、yからxを求める',
    form: '$y=$ {0} $x$ で、\n{a} {1} のとき',
    f: [
      { name: '比例定数', keys: ['frac'], ops: '-.', size: 's' },
      { name: '分かっている値', keys: ['frac'], ops: '-.', size: 's' },
    ],
    o: [{ name: '分かっているほう', items: [{ v: 'x', t: 'x ＝' }, { v: 'y', t: 'y ＝' }] }],
    ex: [vals('val', [-4, 3], ['x']), vals('val', [5, -20], ['y']), vals('val', ['[2/3]', -6], ['x']), vals('val', ['-[3/4]', 9], ['y'])],
    note: 'グラフの上の「$x$ 座標が $3$ の点」の $y$ 座標も、$x=3$ として求められる',
    preview: (v) => {
      const p = readVal(v);
      return boxes(p.l, p.give === 'x' ? nOf(p.l, p.q) : null, p.give === 'y' ? nOf(p.l, p.q) : null, { go: true });
    },
  },
  read: readVal,
  text: (p) => `${flatPro(p.l)} で、${p.give}＝${flat(nOf(p.l, p.q))} のときの ${p.give === 'x' ? 'y' : 'x'}`,
  ask: (p) => ({ text: p.give === 'x' ? `$y=${proMx(p.l)}$ で、$x=${nOf(p.l, p.q)}$ のときの $y$ の値を求めよう。` : `$y=${proMx(p.l)}$ で、$y=${nOf(p.l, p.q)}$ となる $x$ の値を求めよう。` }),
  start: (p) => (p.give === 'x' ? `$x=${nOf(p.l, p.q)}$ のときの $y$ の値を求める` : `$y=${nOf(p.l, p.q)}$ となる $x$ の値を求める`),
  solve: solveVal,
};
