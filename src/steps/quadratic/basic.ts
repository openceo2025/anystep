/* 方程式を解く（eq）・平方の形の空らん（sq）・数を代入して解をえらぶ（chk）・二次方程式をえらぶ（is）・数の問題（num）。
 * 方程式を解く手そのものは、共通の部品 src/kit/quad.ts。 */
import { Q, qabs, qadd, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { at, boxAt, paper, table, type Cell } from '../../figure/chart.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import { answerMx, bMx, Quad, solFig, squareUpFig, whySquareUp } from '../../kit/quad.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { evalQ } from '../../math/ast.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx, sMx } from '../../math/num.ts';
import { coefOf, pdeg, pMxs, psub, toPoly } from '../../math/poly.ts';
import { termwise } from './coef.ts';
import { A_NAMES, sqMx, subst, type P, type Side } from './core.ts';

type Of<K extends P['k']> = Extract<P, { k: K }>;

/* ---- 方程式を解く ---- */

export function solveEq(p: Of<'eq'>): KitSolution {
  const b = steps();
  const q = new Quad(p.L.e, p.R.e, { fig: true });
  b.start(q.line(), {
    label: '問題の式',
    goal: '等号が成り立つ x の値を、ぜんぶ求める',
    desc: '左辺と右辺が等しくなる $x$ をさがす。まず、式の形を見よう',
    fig: q.fig(),
    why: why(
      '二次方程式を解くって、何をすること？',
      '等号が成り立つ $x$ の値を**ぜんぶ**見つけること。その値を、方程式の**解**という。ふつうは2つある。',
      [
        { lines: [eq('x^2', '9')], note: '$x=3$ でも $x=-3$ でも成り立つ。だから、解は2つ' },
        { text: '$x^2$ があるので、一次方程式のように「移項してわる」だけでは終わらない。**2乗をなくす道**が3つある。' },
      ],
      '1つ見つけて、終わりにしないようにしよう。',
    ),
  });
  const r = q.solve(b, { method: p.m });
  return b.done({
    answer: q.answer,
    check: q.check(),
    doneGoal: r.kind === 'none' || r.kind === 'never' ? '解がないことが分かった！' : r.kind === 'all' ? 'いつでも成り立つ式だった！' : r.kind === 'two' ? '2つの解が見つかった！' : '解が見つかった！',
  });
}

/* ---- 平方の形の空らん ---- */

export function solveSq(p: Of<'sq'>): KitSolution {
  const b = steps(),
    h = qdiv(p.b, Q(2)),
    h2 = qmul(h, h),
    ha = qabs(h);
  const L = sqMx(p.b),
    s = h.n < 0 ? '-' : '+';
  const f = (st: 0 | 1 | 2) => squareUpFig(p.b, st);
  b.start(eq(L, `(x${s}○)^2`), {
    label: '問題の式',
    goal: '□ と ○ に入る数を求める',
    desc: h.n > 0 ? '$x^2$ の正方形と、細長い長方形。これを大きい**正方形**に作りかえる' : '$x^2$ の正方形から、細長い長方形をひく。残りが**正方形**になるようにしたい',
    fig: f(0).fig,
  });
  b.add(eq(L, `(x${s}#c{${nMx(ha)}})^2`), {
    label: '係数を半分にする',
    goal: '○ に入る数を決める',
    desc: `$x$ の係数 $${nMx(p.b)}$ を半分にすると $${nMx(h)}$。だから、$○$ は $${nMx(ha)}$`,
    ...f(1),
    why: why(
      'なぜ、半分にするの？',
      `$(x${s}○)^2$ を展開すると、まん中は $${s === '-' ? '-' : ''}2×○×x$。**2倍**して $${nMx(p.b)}$ になる数だから、半分にする。`,
      [{ lines: [ctr(`(x${s}○)^2=x^2${s}2×○×x+○^2`), ctr(`2×○=${nMx(qabs(p.b))}`)], note: 'まん中の項どうしを、見くらべる' }, { fig: squareUpFig(p.b, 1).fig, note: h.n > 0 ? '長方形を半分ずつ、正方形の2つの辺につけた形' : '長方形を半分ずつ、正方形の右と下からひいた形' }],
      `$${nMx(qabs(p.b))}$ を、そのまま入れないように。`,
    ),
    quiz: choose('$○$ に入る数は、どれ？', `$${nMx(ha)}$`, [
      [`$${nMx(qabs(p.b))}$`, '展開すると、まん中は $○$ の2倍になるよ'],
      [`$${nMx(qmul(qabs(p.b), Q(2)))}$`, '2倍するのではなく、半分にするよ'],
      [`$${nMx(qadd(ha, Q(1)))}$`, `2倍して $${nMx(qabs(p.b))}$ になるかな？`],
    ]),
  });
  b.add(eq(L.replace('□', `#b{${nMx(h2)}}`), `(x${s}#c{${nMx(ha)}})^2`), {
    label: '半分の2乗をたす',
    goal: '□ に入る数を決める',
    desc: `${h.n > 0 ? '足りない角' : '2回ひいてしまった角'}は、1辺が $${nMx(ha)}$ の正方形。$${bMx(ha)}^2=${nMx(h2)}$ をたす`,
    ...f(2),
    why: whySquareUp(p.b),
    quiz: choose('$□$ に入る数は、どれ？', `$${nMx(h2)}$`, [
      [`$${nMx(qmul(p.b, p.b))}$`, `先に $${nMx(p.b)}$ を半分にしてから、2乗しよう`],
      [`$${nMx(p.b.n < 0 ? qneg(h2) : qmul(ha, Q(2)))}$`, p.b.n < 0 ? '負の数も、2乗すると正の数だよ' : '2乗は、2倍ではなく「2回かける」ことだよ'],
      [`$${nMx(ha)}$`, '$○$ の数を、2乗するよ'],
    ]),
  });
  return b.done({
    answer: `$□=${nMx(h2)}$、$○=${nMx(ha)}$`,
    check: `$(x${s}${nMx(ha)})^2$ を展開すると、$x^2${sMx(p.b) === '+1' ? '+' : sMx(p.b) === '-1' ? '-' : sMx(p.b)}x+${nMx(h2)}$。左辺と同じになった！`,
    doneGoal: '平方の形ができた！',
  });
}

/* ---- 代入して、解をえらぶ ---- */

type Mk = '' | '○' | '×';
/** 数を入れた結果の表 */
function chkTable(xs: readonly Rat[], n: number, val: readonly { l: Rat; r: Rat; ok: boolean }[], done: boolean = false): Scene {
  const rows: (string | Cell | null)[][] = [['x', '左辺', '右辺', '等しい？']];
  xs.forEach((x, i) => {
    const on = i < n,
      v = val[i];
    const mk: Mk = on ? (v.ok ? '○' : '×') : '';
    rows.push([{ v: nMx(x), bold: true }, on ? nMx(v.l) : '', on ? nMx(v.r) : '', { v: mk, pen: v.ok ? 'b' : 'g', bold: true, ...((i === n - 1 && !done) || (done && v.ok) ? { fill: v.ok ? 'b' : 'g', hot: v.ok } : {}) }]);
  });
  const frac = [...xs, ...val.flatMap((v) => [v.l, v.r])].some((x) => x.d > 1);
  const t = table('ck', rows, { head: 'row', rowH: frac ? 38 : 30, cols: [1, 1.3, 1.3, 1.2] });
  return paper(t.els, t.h, `数を入れた結果の表。${xs.map((x, i) => (i < n ? `${plain(nMx(x))} は${val[i].ok ? '等しい' : '等しくない'}` : '')).filter(Boolean).join('、') || 'まだ何も入れていない'}`);
}
export function solveChk(p: Of<'chk'>): KitSolution {
  const b = steps();
  const zero = p.R.s === '0';
  const val = p.xs.map((x) => {
    const l = evalQ(p.L.e, { x }),
      r = evalQ(p.R.e, { x });
    return { l, r, ok: qeq(l, r) };
  });
  b.start(eq(p.L.s, p.R.s), { label: '問題の式', goal: '等号が成り立つ数を、ぜんぶ見つける', desc: '1つずつ $x$ に入れて、左辺と右辺が等しくなるかを見る', fig: chkTable(p.xs, 0, val) });
  p.xs.forEach((x, i) => {
    const v = val[i],
      X = nMx(x);
    const ls: Line[] = [];
    const row = (name: string, s: Side, w: Rat): void => {
      const t = subst(s.e, 'x', X);
      /* 2乗とかけ算を先にすませた形（16−4−12）。入れた形や答えと同じになるときは、書かない */
      const mid = termwise(s, x),
        ans = `#${v.ok ? 'b' : 'e'}{${nMx(w)}}`;
      if (![t, nMx(w)].some((y) => plain(y) === plain(mid)) && s.e.k === '+') {
        if (mWidth(mx(`${name}=${t}=${mid}=${nMx(w)}`)) < 19) ls.push(ctr(`${name}=${t}=${mid}=${ans}`));
        else ls.push(ctr(`${name}=${t}`), ctr(`=${mid}=${ans}`));
        return;
      }
      if (plain(t) === plain(nMx(w))) ls.push(ctr(`${name}=${nMx(w)}`));
      else if (mWidth(mx(`${name}=${t}=${nMx(w)}`)) < 21) ls.push(ctr(`${name}=${t}=#${v.ok ? 'b' : 'e'}{${nMx(w)}}`));
      else ls.push(ctr(`${name}=${t}`), ctr(`=#${v.ok ? 'b' : 'e'}{${nMx(w)}}`));
    };
    row('左辺', p.L, v.l);
    if (!zero) row('右辺', p.R, v.r);
    /* 左辺の a, b, c。まちがえた計算をしたときの値を出すのに使う */
    const PL = toPoly(p.L.e),
      [a2, a1, a0] = [2, 1, 0].map((d) => coefOf(PL, 'x', d)),
      x2 = qmul(x, x),
      off = (d: Rat): string => `$${nMx(qadd(v.l, d))}$`,
      flat = !/\(/.test(p.L.s);
    b.add(ls, {
      label: `${plain(X)} を入れる`,
      goal: `x が ${plain(X)} のとき、等号が成り立つかを見る`,
      desc: v.ok ? `左辺と右辺が、どちらも $${nMx(v.l)}$。$${X}$ は**解である**` : `左辺は $${nMx(v.l)}$、右辺は $${nMx(v.r)}$。等しくないので、解ではない`,
      fresh: true,
      fig: chkTable(p.xs, i + 1, val),
      ...(i === 0
        ? { why: why('解って、何のこと？', '$x$ に入れたとき、**等号が成り立つ数**のこと。だから、入れてみれば、解かどうかが分かる。', [{ lines: [eq('x^2', '9')], note: '$3$ を入れると $9=9$ で成り立つ。$2$ を入れると $4=9$ で、成り立たない' }], '負の数を入れるときは、かっこをつけよう。') }
        : x.n < 0
          ? { why: why('負の数は、どう入れるの？', '**かっこをつけて**入れる。$x^2$ は、その数を2回かけるので、正の数になる。', [{ lines: [ctr(`(${X})^2=(${X})×(${X})=${nMx(qmul(x, x))}`)] }], `$-${bMx(qabs(x))}^2$ と書くと、$${nMx(qneg(qmul(x, x)))}$ になってしまう。`) }
          : !v.ok
            ? { why: why('等しくならないと、どうなの？', '計算まちがいではない。左辺と右辺が**ちがう数**になったので、この数は**解ではない**、ということ。', [{ fig: chkTable(p.xs, i + 1, val), note: '× のついた数は、解ではない' }]) }
            : { why: why('1つ見つけたら、終わり？', '二次方程式の解は、ふつう**2つ**ある。のこりの数も、ぜんぶ入れてみよう。', [{ fig: chkTable(p.xs, i, val), note: 'まだ、しらべていない数がある' }]) }),
      quiz: choose(`$x=${X}$ を入れると、左辺は？`, `$${nMx(v.l)}$`, [
        flat && a2.n !== 0 && x.n < 0 && [off(qmul(Q(-2), qmul(a2, x2))), `$(${X})^2$ は、正の数になるよ`],
        flat && a2.n !== 0 && [off(qmul(a2, qadd(qmul(Q(2), x), qneg(x2)))), '$x^2$ は、2倍ではなく、同じ数を2回かけるよ'],
        flat && a1.n !== 0 && [off(qmul(Q(-2), qmul(a1, x))), x.n < 0 ? '負の数をかけると、符号が変わるよ。$x$ の項を見なおそう' : '$x$ の項の符号を、たしかめよう'],
        flat && a0.n !== 0 && [off(qneg(a0)), 'さいごの数の項も、いっしょに計算しよう'],
        v.l.n !== 0 && [`$${nMx(qneg(v.l))}$`, '符号を、もう一度たしかめよう'],
        [off(Q(1)), 'もう一度、ゆっくり計算してみよう'],
      ]),
    });
  });
  const hit = p.xs.filter((_, i) => val[i].ok);
  const okT = hit.length ? hit.map((x) => `$${nMx(x)}$`).join('、') : '解は、この中に無い';
  const q = new Quad(p.L.e, p.R.e);
  const miss = p.xs.filter((_, i) => !val[i].ok);
  b.add([], {
    label: '解をまとめる',
    goal: '等号が成り立った数を、ぜんぶ書く',
    desc: hit.length ? `等号が成り立ったのは ${okT}` : '等号が成り立つ数は、この中には無かった',
    fig: chkTable(p.xs, p.xs.length, val, true),
    why: why('ほかに、解はないの？', '二次方程式の解は、**多くても2つ**。3つめは無い。', [{ fig: q.roots.nums.length ? solFig(q.roots) : chkTable(p.xs, p.xs.length, val, true), note: q.roots.nums.length ? `この方程式の解は ${answerMx(q.roots)}` : 'この方程式には、解がない' }]),
    quiz: choose('解は、どれ？', okT, [
      hit.length > 1 && [`$${nMx(hit[0])}$ だけ`, '等号が成り立つ数は、もう1つあるよ'],
      !!miss.length && [`$${nMx(miss[0])}$`, '左辺と右辺は、等しくなったかな？'],
      hit.length > 0 && ['解は、この中に無い', '表の ○ を、見てみよう'],
    ]),
  });
  return b.done({
    answer: okT,
    check: q.roots.nums.length && q.roots.kind !== 'line' ? `方程式を解くと、${answerMx(q.roots)}。${hit.length === q.roots.nums.length ? '入れて見つけた数と、同じになった！' : 'この中に無い解も、あることが分かる。'}` : '方程式を解いても、解はない。入れて調べた結果と合っている。',
    doneGoal: '1つずつ入れて、たしかめられた！',
  });
}

/* ---- 二次方程式をえらぶ ---- */

function isTable(p: Of<'is'>, n: number, tidy: readonly string[], ok: readonly boolean[], done: boolean = false): Scene {
  const t = table(
    'is',
    [
      ['', '整理した形', '二次方程式？'],
      ...p.eqs.map((_, i): (string | Cell)[] => [
        { v: A_NAMES[i], bold: true },
        i < n ? tidy[i] : '',
        i < n ? { v: ok[i] ? '○' : '×', bold: true, pen: ok[i] ? 'b' : 'g', ...((done ? ok[i] : i === n - 1) ? { fill: ok[i] ? 'b' : 'g' } : {}) } : '',
      ]),
    ],
    { head: 'row', rowH: 32, cols: [0.5, 2.4, 1.3] },
  );
  return paper(t.els, t.h, `整理した形の表。${p.eqs.map((_, i) => (i < n ? `${A_NAMES[i]} は二次方程式${ok[i] ? '' : 'ではない'}` : '')).filter(Boolean).join('、') || 'まだ何も書いていない'}`);
}
export function solveIs(p: Of<'is'>): KitSolution {
  const b = steps();
  const P0 = p.eqs.map((e) => psub(toPoly(e.L.e), toPoly(e.R.e)));
  const deg = P0.map((x) => (x.length ? pdeg(x) : 0)),
    ok = deg.map((d) => d === 2),
    tidy = P0.map((x) => `${x.length ? pMxs(x) : '0'}=0`);
  b.start(
    p.eqs.map((e, i) => ctr(`"${A_NAMES[i]}"　${e.L.s}=${e.R.s}`)),
    {
      label: '問題の式',
      goal: '整理して、x の2乗の項が残る式をえらぶ',
      desc: '見た目では決めない。右辺を 0 にして、整理してから見る',
      fig: isTable(p, 0, tidy, ok),
      why: why('二次方程式って、どんな式？', '右辺を 0 にして整理したとき、$ax^2+bx+c=0$（$a$ は 0 でない）の形になる方程式。', [{ lines: [ctr('x^2-3x+1=0'), ctr('x^2-9=0'), ctr('2x^2=0')], note: '$x$ の項や数の項は、無くてもよい。$x^2$ の項は、かならず要る' }]),
    },
  );
  p.eqs.forEach((e, i) => {
    const l = toPoly(e.L.e),
      r = toPoly(e.R.e);
    const open = /\(/.test(e.L.s + e.R.s),
      had = /\^2|x\(|\)\(|\)\^/.test(e.L.s + e.R.s);
    const say = ok[i] ? `$x^2$ の項が残った。二次方程式**である**` : deg[i] === 3 ? '$x^3$ の項がある。二次方程式**ではない**' : deg[i] === 1 ? had ? '$x^2$ の項が**消えて**、一次方程式になった' : '$x^2$ の項が、はじめから無い。これは一次方程式' : '$x$ が、ぜんぶ消えてしまった。二次方程式**ではない**';
    b.group({
      label: `${A_NAMES[i]} を整理する`,
      goal: `${A_NAMES[i]} の右辺を 0 にして、x の2乗の項が残るかを見る`,
      desc: say,
      quiz: choose(`${A_NAMES[i]} $${e.L.s}=${e.R.s}$ は、二次方程式？`, ok[i] ? '二次方程式である' : '二次方程式ではない', [[ok[i] ? '二次方程式ではない' : '二次方程式である', ok[i] ? '右辺を 0 にして整理すると、$x^2$ の項はどうなるかな？' : '見た目だけでなく、整理してから、いちばん大きい次数を見よう']]),
    });
    const last = {
      desc: say,
      fig: isTable(p, i + 1, tidy, ok),
      why: ok[i]
        ? why('どこを見れば、分かるの？', '整理した式で、**いちばん次数の高い項**を見る。$x^2$ なら、二次方程式。', [{ lines: ctr(tidy[i]), note: 'この式は、$x^2$ の項がいちばん高い' }], '$x$ の項や数の項が無くても、二次方程式だよ。')
        : deg[i] === 3
          ? why('2乗もあるのに、ちがうの？', 'いちばん次数の高い項が $x^3$。これは三次方程式という、別のなかま。', [{ lines: ctr(tidy[i]), note: 'いちばん高い次数は 3' }])
          : had
            ? why('2乗があったのに、ちがうの？', '左辺と右辺に同じ $x^2$ があると、整理したときに**消えてしまう**。', [{ lines: [ctr(`${e.L.s}=${e.R.s}`), ctr(tidy[i])], note: '整理する前と、あと' }], '整理するまでは、二次方程式かどうかは決められない。')
            : why('文字があれば、二次方程式？', '$x$ の**2乗**の項が要る。$x$ の1乗だけなら、一次方程式。', [{ lines: ctr(tidy[i]), note: 'いちばん高い次数は 1' }]),
    };
    /* はじめから「整理した形＝0」なら、1手で見る */
    if (e.R.s === '0' && plain(`${e.L.s}=0`) === plain(tidy[i])) {
      b.step(eq(e.L.s, e.R.s), { label: `${A_NAMES[i]} の式を見る`, fresh: true, ...last, desc: `もう、整理した形になっている。${say}` });
      return;
    }
    b.step(eq(e.L.s, e.R.s), { label: `${A_NAMES[i]} の式`, desc: open ? '先に、かっこをはずす' : '右辺の項を、左辺へ移す', fresh: true });
    if (open) b.step(eq(pMxs(l) || '0', r.length ? pMxs(r) : '0'), { label: 'かっこをはずす', desc: 'かっこの中の $x$ どうしをかけると、$x^2$ が出てくる' });
    /* 移項した形を見せてから、まとめる（x² どうしが消えるのが見えるように） */
    const neg = pMxs(psub([], r));
    const moved = r.length && l.some((t) => r.some((u) => (t.m.x ?? 0) === (u.m.x ?? 0)));
    if (moved) b.step(eq(`${pMxs(l)}${neg.startsWith('-') ? '' : '+'}${neg}`, '0'), { label: '移項する', desc: '右辺の項を左辺へ。＝ をこえると、符号が変わる' });
    b.step(ctr(tidy[i]), {
      label: moved ? '同類項をまとめる' : r.length ? '右辺を 0 にする' : '整理する',
      ...last,
    });
  });
  const names = A_NAMES.slice(0, p.eqs.length);
  const pickT = (o: readonly boolean[]): string => names.filter((_, i) => o[i]).join('、') || 'どれもちがう';
  const okT = pickT(ok);
  const alt = [ok.map((x) => !x), ok.map(() => true), names.map((_, i) => ok.findIndex((x) => x) === i), ok.map((_, i) => i === 0)].map(pickT);
  b.add([], {
    label: '二次方程式をえらぶ',
    goal: '2乗の項が残った式を、ぜんぶえらぶ',
    desc: okT === 'どれもちがう' ? '$x^2$ の項が残った式は、無かった' : `$x^2$ の項が残ったのは、${okT}`,
    fig: isTable(p, 3, tidy, ok, true),
    why: why('えらぶときの、こつは？', '「右辺を 0 → 整理 → いちばん高い次数を見る」の順に、どの式も同じように調べる。', [{ fig: isTable(p, 3, tidy, ok, true) }]),
    quiz: choose(
      '二次方程式は、どれ？',
      okT,
      alt.map((a): [string, string] => [a, '整理した形の表で、$x^2$ の項があるかを見よう']),
    ),
  });
  return b.done({ answer: okT, check: `整理した式の次数は、${names.map((n, i) => `${n} が ${P0[i].length ? deg[i] : 0}`).join('、')}。2 のものが、二次方程式。`, doneGoal: '整理して、見分けられた！' });
}

/* ---- 数の問題 ---- */

/** ことばの式を、箱で見せる図。st：0 箱だけ（＝ や ＋ は、問いの答えになるので、まだ書かない）、1 式も入れた */
function wordFig(p: Of<'num'>, st: 0 | 1): Scene {
  const els: El[] = [];
  const bx = (id: string, x: number, w: number, t: string, v: string, pen: 'a' | 'b' | 'c' | 'e'): void => {
    els.push(boxAt(`w-b${id}`, x, 8, w, 34, { pen, fill: 0.14, w: 2, enter: 'none' }), txt(`w-t${id}`, at(x + w / 2, 25), t, { size: 13.5, enter: 'none' }));
    if (st) els.push(seg(`w-a${id}`, at(x + w / 2, 45), at(x + w / 2, 60), { ends: '>', w: 1.8, pen }), txt(`w-v${id}`, at(x + w / 2, 76), v, { size: 18, pen, bold: true }));
  };
  bx('l', 2, 92, 'xを2乗した数', 'x^2', 'e');
  if (st) els.push(txt('w-e', at(107, 25), '=', { size: 18 }));
  bx('m', 120, 100, p.m === 1 ? 'x' : `xの${p.m}倍`, p.m === 1 ? 'x' : `${p.m}x`, 'a');
  if (st) els.push(txt('w-o', at(235, 25), p.more ? '+' : '-', { size: 20, bold: true }));
  bx('d', 250, 72, st ? `${p.d}` : `ちがい${p.d}`, `${p.d}`, 'b');
  if (st) els.push(txt('w-e2', at(107, 76), '=', { size: 18 }), txt('w-o2', at(235, 76), p.more ? '+' : '-', { size: 20, bold: true }));
  if (!st) return paper(els, 90, `x を2乗した数と、${p.m === 1 ? 'x' : `x の${p.m}倍`}。ちがいは ${p.d}`);
  return paper(els, 90, `x を2乗した数は、x の${p.m}倍${p.more ? 'に' : 'から'} ${p.d} を${p.more ? 'たした' : 'ひいた'}数と等しい`);
}
export function solveNum(p: Of<'num'>): KitSolution {
  const b = steps();
  const mx1 = p.m === 1 ? 'x' : `${p.m}x`,
    R = `${mx1}${p.more ? '+' : '-'}${p.d}`,
    R2 = `${mx1}${p.more ? '-' : '+'}${p.d}`;
  b.start([], { label: '問題', goal: '式をつくって、x の値を求める', desc: `「2乗した数」と「${p.m === 1 ? 'もとの数' : '何倍した数'}」をくらべている`, fig: wordFig(p, 0) });
  b.add(eq('x^2', R), {
    label: '方程式をつくる',
    goal: '等しい2つの量を見つけて、＝ でつなぐ',
    desc: `2乗した数が $x^2$、${p.m === 1 ? 'もとの数' : `$${p.m}$ 倍した数`}が $${mx1}$。${p.more ? '大きい' : '小さい'}ほうに合わせて $${p.d}$ を${p.more ? 'たす' : 'ひく'}`,
    fig: wordFig(p, 1),
    why: why(
      `${p.d} は、どちらにつけるの？`,
      `「2乗した数のほうが $${p.d}$ ${p.more ? '大きい' : '小さい'}」。だから、$${mx1}$ ${p.more ? 'に' : 'から'} $${p.d}$ を${p.more ? 'たす' : 'ひく'}と、2乗した数に**追いつく**。`,
      [{ lines: [ctr(`x^2=${R}`)], note: '＝ の左と右が、同じ大きさになるようにそろえる' }],
      '「2倍」は $2x$、「2乗」は $x^2$。まちがえやすいので、気をつけよう。',
    ),
    quiz: choose('どの式になる？', `$x^2=${R}$`, [
      [`$x^2=${R2}$`, `${p.more ? '大きい' : '小さい'}のは、2乗した数のほう。＝ でつり合うのは、どちら？`],
      [`$2x=${R}$`, '「2乗」は、同じ数を2回かけることだよ'],
      [`$x^2=${p.d}×${mx1}$`, `「$${p.d}$ だけ${p.more ? '大きい' : '小さい'}」は、かけ算ではないよ`],
    ]),
  });
  const q = new Quad('x^2', R);
  const r = q.solve(b, { fold: true });
  const S = p.pos ? r.xs.filter((_, i) => r.nums[i] > 0) : r.xs;
  const ans = S.length ? S.map((x) => `$x=${x}$`).join('、') : '';
  if (r.kind === 'none')
    return b.done({ answer: 'あてはまる数はない', check: `2乗した数は、いつも $${R}$ より大きい。問題の数を見直そう。`, doneGoal: 'あてはまる数は、無かった！' });
  b.add([], {
    label: '問題に合うかを見る',
    goal: '求めた解が、問題の条件に合うかをたしかめる',
    desc: !p.pos ? (r.xs.length > 1 ? '「ある数」なので、負の数でもよい。どちらも答えになる' : '「ある数」なので、どんな数でもよい。この解が答えになる') : S.length === r.xs.length ? `$x$ は正の数。求めた解は、${r.xs.length > 1 ? 'どちらも合う' : '条件に合っている'}` : S.length ? `$x$ は正の数なので、${ans} だけが答え` : '$x$ は正の数だけれど、正の解が無い。あてはまる数はない',
    fig: solFig(r),
    why: why('なぜ、もう一度たしかめるの？', '方程式の解が、いつも**問題の答え**になるとはかぎらない。「正の数」「人数」「長さ」などの条件を見る。', [{ fig: solFig(r), note: p.pos ? '0 より右の点だけが、正の数' : r.xs.length > 1 ? 'どちらの点も、条件に合っている' : 'この点が、条件に合っている' }], '答える前に、問題文をもう一度読もう。'),
    quiz: S.length
      ? choose('問題の答えは、どれ？', ans, [
          S.length < r.xs.length && [answerMx(r).includes('±') ? answerMx(r) : r.xs.map((x) => `$x=${x}$`).join('、'), '問題に「正の数」と書いてあるよ'],
          S.length === r.xs.length && r.xs.length > 1 && [`$x=${r.xs[1]}$ だけ`, p.pos ? 'どちらも、正の数だよ' : '「ある数」は、負の数でもいいよ'],
          r.xs.length > 1 && [`$x=${r.xs[0]}$ だけ`, S.length < r.xs.length ? 'それは、正の数かな？' : 'もう1つの解も、条件に合うかな？'],
          r.xs.length === 1 && ['あてはまる数はない', '求めた解は、条件に合っているよ'],
        ])
      : [],
  });
  /* 答えの数（√ の無いとき）を、ぜんぶ問題文にもどして、たしかめる */
  const say = S.map((s) => {
    const z = s === r.xs[0] ? qadd(r.p, qneg(r.c)) : qadd(r.p, r.c);
    return `$x=${s}$ のとき、2乗した数は $${nMx(qmul(z, z))}$、$${p.m === 1 ? 'x' : `${p.m}x`}$ は $${nMx(qmul(z, Q(p.m)))}$`;
  });
  return b.done({
    answer: ans || 'あてはまる数はない',
    check: S.length && r.n === 1 ? `${say.join('。')}。${S.length > 1 ? 'どちらも、' : ''}2乗した数のほうが $${p.d}$ ${p.more ? '大きい' : '小さい'}。問題と合っている！` : q.check(),
    doneGoal: '問題の答えが出た！',
  });
}
