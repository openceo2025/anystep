/* 等式の変形の「なぜ？」。その問題の文字と数で説明する。
 * 天びんの図は、左の皿が左辺、右の皿が右辺。両方に同じことをすれば、つり合ったまま、が目で見えるようにする。 */
import { Q, qneg } from '../../core/rational.ts';
import { at, boxAt as box, paper } from '../../figure/chart.ts';
import { seg, poly, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { eqMx, isOne, mulMx, nm, plainTs, putS, sideMx, sideVal, splitS, tmMx, type Mul, type Side, type Tm } from './core.ts';

/** 皿にのせる箱 */
export interface Blk {
  id: string;
  v: string;
  pen?: Pen;
  /** とりのぞく所（点線のわくだけ） */
  gone?: boolean;
  hot?: boolean;
}
/** 天びん。左右の皿に、箱を2つずつならべて積む */
export function scale(l: readonly Blk[], r: readonly Blk[], alt: string, o: { note?: string } = {}): Scene {
  const Y = 116,
    els: El[] = [
      seg('beam', at(26, Y + 8), at(301, Y + 8), { w: 3, enter: 'none' }),
      poly('foot', [at(163, Y + 9), at(148, Y + 32), at(178, Y + 32)], { fill: 0.25, enter: 'none' }),
      seg('pl', at(30, Y), at(140, Y), { w: 2.4, pen: 'g', enter: 'none' }),
      seg('pr', at(187, Y), at(297, Y), { w: 2.4, pen: 'g', enter: 'none' }),
    ];
  const side = (bs: readonly Blk[], cx: number): void => {
    const wide = bs.some((b) => mWidth(mx(b.v)) * 15 > 46) || bs.length === 1;
    const cols = wide ? 1 : 2,
      w = wide ? 104 : 50,
      h = bs.length > (wide ? 3 : 6) ? 21 : bs.length > 2 && wide ? 28 : 32;
    bs.forEach((b, i) => {
      const c = i % cols,
        row = Math.floor(i / cols),
        last = !wide && i === bs.length - 1 && bs.length % 2 === 1;
      const x = wide ? cx - w / 2 : last ? cx - w / 2 : cx - w - 1 + c * (w + 2),
        y = Y - (row + 1) * (h + 2) + 1;
      els.push(box(b.id, x, y, w, h, { pen: b.pen ?? 'b', fill: b.gone ? 0 : 0.2, dash: !!b.gone, o: b.gone ? 0.5 : 1, w: 1.6, hot: !!b.hot }));
      els.push(txt(`${b.id}-t`, at(x + w / 2, y + h / 2), b.v, { size: Math.min(15, (w - 6) / Math.max(1, mWidth(mx(b.v)))), pen: b.pen ?? 'b', o: b.gone ? 0.5 : 1 }));
    });
  };
  side(l, 85);
  side(r, 242);
  if (o.note) els.push(txt('note', at(163, 12), `"${o.note}"`, { size: 13, pen: 'g' }));
  return paper(els, 152, alt);
}

const short = (s: string, n: number = 6.4): boolean => mWidth(mx(s)) <= n;
const rep = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));

/** ほかの文字は、数と同じ：文字に数を入れた式とならべて見せる */
export function whyRole(L: Side, R: Side, v: string, others: readonly string[], eg?: Record<string, number>): Why {
  /* 片方の辺が文字1つだけ（S や m）なら、それは大きめの数にすると、見なれた方程式になる */
  const vals = [3, 4, 2, 5, 6, 7];
  const put = others.filter((x) => x !== 'π').slice(0, 5);
  const lone = [plain(sideMx(L)), plain(sideMx(R))];
  let n = 0;
  const env = Object.fromEntries(put.map((x) => [x, lone.includes(plain(x)) ? 12 : vals[n++ % vals.length]]));
  /* できれば、答えが正の整数になる数をえらぶ（方程式として、見なれた形になる） */
  const good = (e: Record<string, number>): boolean => {
    const f = (x: number): number => sideVal(L, { ...e, π: Math.PI, [v]: x }) - sideVal(R, { ...e, π: Math.PI, [v]: x });
    const [y1, y2, y3] = [f(1), f(2), f(3)];
    const x = 1 - y1 / (y2 - y1);
    return Math.abs(y3 - 2 * y2 + y1) < 1e-9 && x > 0.5 && Math.abs(x - Math.round(x)) < 1e-9;
  };
  if (eg) {
    /* 公式ごとに、ありそうな数が決めてあるとき。左辺の1文字は、計算で出す */
    const at1 = { ...eg, π: Math.PI };
    for (const x of put) env[x] = eg[x] ?? Math.round(sideVal(plain(sideMx(L)) === plain(x) ? R : L, at1));
  } else if (put.length && put.length <= 3 && !good(env)) {
    const pool = [3, 4, 2, 5, 6, 1, 10, 7, 12, 8, 20];
    const go = (i: number, e: Record<string, number>): boolean => {
      if (i === put.length) {
        if (good(e)) Object.assign(env, e);
        return good(e);
      }
      return pool.some((x) => !Object.values(e).includes(x) && go(i + 1, { ...e, [put[i]]: x }));
    };
    go(0, {});
  }
  const say = put.map((x) => `$${x}=${env[x]}$`).join('、');
  const lines: Line[] = [eq(sideMx(putS(L, env)), sideMx(putS(R, env)))];
  return why(
    'なぜ、ほかの文字を数と思えるの？',
    `文字は、数の代わり。$${v}$ いがいの文字も、本当は**何かの数**。だから、数と同じように計算してよい。`,
    [
      { lines: eq(sideMx(L), sideMx(R)), note: 'もとの式' },
      ...(put.length ? [{ lines, note: `たとえば ${say} なら、こうなる。$${v}$ だけの方程式なので、いつもの手順で解ける` }] : []),
      { text: `文字のままでも、**手順は同じ**。答えが、数ではなく「ほかの文字を使った式」になるだけだよ。` },
    ],
    `$${v}$ が右辺にも残っていたら、まだ「$${v}$ について解いた」ことにはならない。`,
  );
}

/** 左右を入れかえてよいわけ */
export function whySwap(L: Side, R: Side): Why {
  const a = sideMx(L),
    b = sideMx(R);
  return why(
    'なぜ、左右を入れかえていいの？',
    '「$A$ と $B$ は等しい」と「$B$ と $A$ は等しい」は、**同じこと**。だから $A=B$ なら $B=A$。',
    [
      {
        play: [
          scale([{ id: 'a', v: a, pen: 'b' }], [{ id: 'b', v: b, pen: 'a' }], 'つり合っている天びん', { note: 'つり合っている天びんを' }),
          scale([{ id: 'b', v: b, pen: 'a' }], [{ id: 'a', v: a, pen: 'b' }], '左右の皿を入れかえた天びん。つり合ったまま', { note: '反対がわから見ても、つり合っている' }),
        ],
        note: `$${a}=${b}$ も $${b}=${a}$ も、同じ意味`,
      },
      { lines: [ctr('3+4=7'), ctr('7=3+4')], note: '数の式でも、入れかえて正しい' },
    ],
    '辺を**まるごと**入れかえるときは、符号は変わらない。符号が変わるのは、項を1つだけ動かす「移項」のとき。',
  );
}

/** 両辺に同じものをかけてよいわけ・片方だけではいけないわけ */
export function whyMul(L: Side, R: Side, L2: Side, R2: Side, M: Mul, v: string): Why {
  const m = mulMx(M),
    a = sideMx(L),
    b = sideMx(R);
  const num = !M.up.length;
  const n = M.n;
  const blocks: Why['blocks'] = [];
  /* 分数のある長い式は、4つ積むと重なるので、3つまで */
  const tall = [a, b].some((s) => s.includes('[') && mWidth(mx(s)) * 15 > 46);
  if (num && n <= (tall ? 3 : 4))
    blocks.push({
      play: [
        scale([{ id: 'l0', v: a, pen: 'a' }], [{ id: 'r0', v: b }], '左辺と右辺がつり合っている', { note: '左辺と右辺は、つり合っている' }),
        scale(
          rep(n, (i) => ({ id: `l${i}`, v: a, pen: 'a' as Pen })),
          rep(n, (i) => ({ id: `r${i}`, v: b })),
          `両方の皿を ${n} 倍にした。つり合ったまま`,
          { note: `両方を ${n} 倍にすれば、つり合ったまま` },
        ),
      ],
      note: `$${a}$ が $${n}$ つで $${sideMx(L2)}$、$${b}$ が $${n}$ つで $${sideMx(R2)}$`,
    });
  blocks.push({ lines: eq(`${a.length > 12 || L.ts.length > 1 ? `(${a})` : a}#e{×${m}}`, `${R.ts.length > 1 ? `(${b})` : b}#e{×${m}}`), note: `両辺に $${m}$ をかけると、分母が約分されて消える` });
  blocks.push({ lines: eq(sideMx(L2), sideMx(R2)), note: '分数がなくなって、あとの計算がらくになる' });
  return why(
    num ? 'なぜ、先に分母をなくすの？' : `なぜ、両辺に ${nm(m)} をかけるの？`,
    num ? `分数があると、わり算やかっこの計算がややこしい。等しいものは、**両方に同じ数**をかけても等しい。` : `分母に文字があると、$${v}$ を取り出せない。等しいものは、**両方に同じもの**をかけても等しい。`,
    blocks,
    L.ts.length + R.ts.length > 2 && ![...L.ts, ...R.ts].some((t) => t.c.d === 1 && !t.dn.length) ? 'かけるのは、**両辺の、すべての項**。1つの項だけに、かけないように。' : L.ts.length + R.ts.length > 2 ? `かけるのは、**両辺の、すべての項**。分数でない項に、かけわすれやすい。` : `左辺だけに $${m}$ をかけると、つり合いがくずれてしまう。かならず**両辺に**かけよう。`,
  );
}

/** 移項で符号が変わるわけ */
export function whyMove(L: Side, R: Side, t: Tm, fromL: boolean, L2: Side, R2: Side, v: string): Why {
  const back = tmMx({ ...t, c: qneg(t.c) }, false),
    me = tmMx(t);
  const W = mWidth(mx(sideMx(L) + back)) + mWidth(mx(sideMx(R) + back));
  const blocks: Why['blocks'] = [];
  const pos = (s: Side): boolean => s.ts.every((x) => x.c.n > 0 && short(tmMx(x)));
  if (fromL && t.c.n > 0 && pos(L) && pos(R) && L.ts.length + R.ts.length <= 5 && short(`${sideMx(R)}-${me}`, 7)) {
    const lb = (gone: boolean): Blk[] => L.ts.map((x) => ({ id: x.id, v: tmMx(x), pen: x === t ? 'b' : ('a' as Pen), gone: gone && x === t }));
    blocks.push({
      play: [
        scale(lb(false), [{ id: 'r', v: sideMx(R) }], '左の皿に2つの項、右の皿に右辺がのって、つり合っている', { note: `左の皿から ${plain(me)} を取りたい` }),
        scale(lb(true), [{ id: 'r', v: `${sideMx(R)}#e{${back}}`, hot: true }], '両方の皿から同じものを取った。つり合ったまま', { note: `右からも ${plain(me)} を取れば、つり合ったまま` }),
      ],
      note: `左から $${me}$ が消えて、右には $#e{${back}}$ が書かれる`,
    });
  }
  if (W < 21)
    blocks.push({ lines: eq(`${sideMx(L)}#e{${back}}`, `${sideMx(R)}#e{${back}}`), note: `${t.c.n > 0 ? `両辺から $${me}$ をひく` : `両辺に $${back.replace(/^\+/, '')}$ をたす`}と、${fromL ? '左辺' : '右辺'}の $${me}$ が消える` });
  else blocks.push({ lines: [eq(`${v}+5`, '12'), eq(`${v}+5#e{-5}`, '12#e{-5}'), eq(v, '12#e{-5}')], note: '小さい数の式で見ると、$+5$ が $-5$ になって右辺へうつったように見える' });
  blocks.push({ lines: eq(sideMx(L2), sideMx(R2)), note: `$${me}$ が ＝ をこえて $${back}$ になったように見える。これが**移項**` });
  const rn = R2.ts;
  const mixed = rn.length > 1;
  return why('移項すると、なぜ符号が変わるの？', '等しいものに**同じものをたしても、ひいても**、等しいまま。それを短く書いたのが移項。', blocks, mixed ? `$${plainTs(rn)}$ は、これ以上まとめられない。文字の部分がちがう項は、1つにできないよ。` : '動かした項だけ、符号が変わる。動かしていない項は、そのまま。');
}

/** かっこを、1つのまとまりのまま残すわけ */
export function whyKeep(R: Side, K: Mul, v: string): Why {
  const k = mulMx(K);
  return why(
    'かっこは、そのままでいいの？',
    `$${v}$ をふくむかっこが1つだけなら、**かっこごと1つの数**と思って、前の $${k}$ で両辺をわればよい。`,
    [
      { lines: [ctr(`${k}×#a{□}=${sideMx(R)}`), ctr(`#a{□}=[${sideMx(R)}/${mulMx(K, true)}]`)], note: 'かっこを □ でかくすと、かけ算の式に見える' },
      { lines: [ctr('2×#a{□}=10'), ctr('#a{□}=5')], note: '数の式で考えると、$□$ は $10÷2$' },
      { text: `かっこをはずしてから $${v}$ の項を取り出しても、同じ答えになる。わるほうが、手が少なくてすむ。` },
    ],
    `かっこを残したまま、中の一部だけを移項することはできない。まず、かっこの前の $${k}$ をなくそう。`,
  );
}

/** 文字や数を、まとめてわってよいわけ */
export function whyDivMono(t: Tm, R: Side, K: Mul, v: string): Why {
  const k = mulMx(K),
    fs = [...(K.n !== 1 ? [`${K.n}`] : []), ...K.up.flatMap((f) => (f.k === 'v' ? Array.from({ length: f.n }, () => f.v) : [mulMx({ n: 1, up: [f] })]))];
  const r = sideMx(R);
  const blocks: Why['blocks'] = [{ lines: ctr(`${[...fs, `#a{${v}}`].join('×')}=${r}`), note: `$${tmMx(t)}$ は、$${v}$ に $${k}$ がかかった形` }];
  if (fs.length > 1 && fs.length < 5) {
    blocks.push({ lines: ctr(`#a{${v}}=${r}÷${fs.map((f) => (/[-+]/.test(f) ? f : f)).join('÷')}`), note: '1つずつ順にわっていくと、こうなる' });
    blocks.push({ lines: [ctr('30÷2÷3=5'), ctr('30÷(2×3)=5')], note: '数でたしかめると、1つずつわっても、まとめてわっても同じ' });
  } else blocks.push({ lines: [ctr('4×#a{□}=12'), ctr('#a{□}=[12/4]')], note: `数の式と同じ。$${k}$ も「何かの数」だから、わってよい` });
  blocks.push({ lines: ctr(`#a{${v}}=[${r}/${mulMx(K, true)}]`), note: 'わり算は、分数の形で書く' });
  const letter = K.up.some((f) => f.k === 'g' || f.v !== 'π');
  return why(
    fs.length > 1 ? `なぜ、${nm(k)} でまとめてわれるの？` : `なぜ、${nm(k)} でわっていいの？`,
    `等しいものを**同じ数でわっても**、等しいまま。$${v}$ にかかっているもの全部でわると、$${v}$ だけが残る。`,
    blocks,
    letter ? '文字でわるときは、その文字が $0$ でないことが約束。長さや個数なら、$0$ ではないので安心。' : '係数でわるのは、移項とはちがう。符号は変わらない。',
  );
}

/** 分子が2つより多い項のときの、わり算 */
export function whyDivAll(R: Side, D: Side, K: Mul, v: string): Why {
  const parts = splitS(D),
    k = mulMx(K);
  const S: Side = { ts: R.ts, dn: K };
  const split = R.ts.map((t, i) => `${t.c.n < 0 ? '-' : i ? '+' : ''}[${tmMx({ ...t, c: Q(Math.abs(t.c.n), t.c.d) })}/${mulMx(K, true)}]`).join('');
  const bad0 = R.ts.map((t, i) => (i === 0 ? tmMx(parts[0]) : tmMx(t, false))).join('');
  return why(
    'なぜ、全部の項をわるの？',
    `両辺をわるときは、右辺の**ぜんぶ**を $${k}$ でわる。1本の長い分数の線は、「上の全部をわる」という印。`,
    [
      { lines: [ctr(`[12-6/3]=[6/3]=2`), ctr(`[12/3]-[6/3]=4-2=2`)], note: '数でたしかめると、どちらの項もわって、同じ $2$ になる' },
      { lines: ctr('#e{4}-6=-2'), note: '$12$ だけを $3$ でわると、ちがう数になってしまう' },
      { lines: [ctr(`${v}=${sideMx(S)}`), ...(mWidth(mx(split)) < 16 ? [ctr(`${v}=${split}`)] : [])], note: `この問題でも、$${R.ts.map((t) => tmMx(t)).join('$ と $')}$ の、どれも $${k}$ でわる` },
      ...(D.dn && mWidth(mx(plainTs(parts))) < 16 ? [{ lines: ctr(`${sideMx(D)}=${plainTs(parts)}`), note: '1つの分数で書いても、項ごとに分けて書いても、同じこと。どちらも正しい' }] : []),
    ],
    `$${v}=${bad0}$ のように、はじめの項だけをわらないように。`,
  );
}

/** 分子の全部と分母を、同じ数で約分する */
export function whyReduce(a: Side, b: Side, cut: Mul): Why {
  const c = mulMx(cut);
  return why(
    a.ts.length > 1 ? 'なぜ、全部の項を約分するの？' : '文字も、約分していいの？',
    a.ts.length > 1 ? `分母と、分子の**ぜんぶの項**を、同じ $${c}$ でわる。1つでもわれない項があれば、約分できない。` : `文字も数の代わり。分子と分母の**両方にかかっている**ものは、数と同じように約分できる。`,
    [
      { lines: ctr(`${sideMx(a)}=${sideMx(b)}`), note: `分子と分母を、どれも $${c}$ でわった` },
      a.ts.length > 1 ? { lines: [ctr('[4+6/2]=[10/2]=5'), ctr('[4+6/2]=2+3=5')], note: '数でたしかめると、どちらの項もわったときだけ、同じ $5$ になる' } : { lines: [ctr('[2×5/3×5]=[2/3]')], note: '数の分数で、上と下の $5$ を消すのと同じ' },
    ],
    a.ts.length > 1 ? '分子の1つの項だけを、分母と約分してはいけない。' : 'たし算でつながっている文字は、約分できない。',
  );
}

export function whyNeg(L: Side, R: Side, L2: Side, R2: Side): Why {
  return why(
    'なぜ、両辺に −1 をかけるの？',
    '$-1$ をかけると、**どの項も符号が反対**になる。$-$ をなくしておくと、わり算の符号でまちがえにくい。',
    [
      { lines: [eq(sideMx(L), sideMx(R)), eq(sideMx(L2), sideMx(R2))], note: '左辺も右辺も、全部の項の符号が変わる' },
      { lines: [ctr('-5=2-7'), ctr('5=-2+7')], note: '数の式でも、全部の符号を変えて、正しいまま' },
    ],
    '右辺のはじめの項だけ符号を変えて、うしろの項をわすれないように。',
  );
}
export function whyOpen(t: Tm, ts: readonly Tm[]): Why {
  const a = tmMx(t),
    b = plainTs(ts);
  return why(
    'なぜ、かっこの中の全部にかけるの？',
    'かっこの前の数や文字は、かっこの中の**どの項にも**かかっている（分配法則）。',
    [
      { lines: ctr(`${a}=${b}`), note: 'かっこの中の項を、1つずつ、かけ算する' },
      { lines: [ctr('2(3+4)=2×7=14'), ctr('2×3+2×4=6+8=14')], note: '数でたしかめると、同じ $14$ になる' },
    ],
    t.c.n < 0 ? 'かっこの前が $-$ のときは、うしろの項の符号も変わる。' : 'うしろの項へ、かけわすれないように。',
  );
}
export function whyFactor(L: Side, L2: Side, v: string): Why {
  const g = sideMx(L2);
  return why(
    `なぜ、${nm(v)} を1つにできるの？`,
    `分配法則を**逆向き**に使う。どの項にも $${v}$ がかかっているので、$${v}$ をかっこの外に出せる。`,
    [
      { lines: [ctr(`5${v}-2${v}=(5-2)${v}`), ctr(`${sideMx(L)}=${g}`)], note: '係数が数のときと、同じ考え方' },
      { text: `かっこをはずすと、$${sideMx(L)}$ にもどる。だから、同じ式だと分かる。` },
    ],
    `$${v}$ が2か所に残ったままでは、$${v}=…$ の形にできない。`,
  );
}
export function whySum(before: readonly Tm[], after: readonly Tm[]): Why {
  return why('まとめられるのは、どんな項？', '**文字の部分が同じ項**だけを、1つにまとめられる。', [
    { lines: ctr(`${plainTs(before)}=${plainTs(after)}`), note: '係数どうしを計算する。文字の部分は、そのまま' },
    { lines: [ctr('5x-2x=3x'), ctr(`5x-2"（これ以上まとめられない）"`)], note: '文字の部分がちがう項は、そのまま残す' },
  ]);
}
export { eqMx, isOne };
