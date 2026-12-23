/* 身のまわり：はしご、地図と標高、高い所から見わたせるきょり。 */
import { choose, steps, why } from '../../kit/build.ts';
import { ap, chooseVal, ctr, eq, fin, fits, M, N, near, puller, Q, rLen, ratOf, say, nMx, T, take, UserError, vals, decOf, powMx, sqOf, type Job, type Len, type Part1 } from './base.ts';
import { F1 } from './pyr.ts';
import { circ, dotp, Fig, planePane, poly, seg } from './fig.ts';
import { whyTangent } from './whys.ts';

const meter = (s: string): string => `$${s}'m'$`;

/* ---- はしご ---- */

const lad: Part1 = {
  kind: {
    k: 'lad',
    name: '立てかけたはしご',
    group: '身のまわり',
    sub: '高さ・はしごの長さ',
    form: 'はしごを、下のはしが壁から {0} m はなれるように\n立てかけた。{a}が {1} m のとき、もう一方は？',
    f: [F1('壁からのはなれ'), F1('長さ')],
    o: [{ name: 'わかっているもの', items: [{ v: 'l', t: 'はしごの長さ' }, { v: 'h', t: 'とどく高さ' }] }],
    ex: [vals('lad', [0.7, 2.5], ['l']), vals('lad', [2, 6], ['l']), vals('lad', [1.5, 2], ['h'])],
    note: 'はしごの長さが分かっていれば高さを、高さが分かっていれば長さを求める',
  },
  read(v): Job {
    const d = rLen(v, 0, '壁からのはなれ', { max: 99 });
    const byL = v.o[0] === 'l';
    const g = rLen(v, 1, byL ? 'はしごの長さ' : 'とどく高さ', { max: 99 });
    if (byL && N(g) <= N(d) + 1e-9) throw new UserError(`はしごは、壁からのはなれ（${T(d)} m）より長くないと、壁にとどきません。もっと長くしてください`);
    const [D, H] = [N(d), byL ? Math.sqrt(N(g) ** 2 - N(d) ** 2) : N(g)];
    const m = Math.max(D, H);
    const [x, z] = [Math.max(D / m, 0.34), Math.max(H / m, 0.34)];
    /* はしごの横木 */
    const rungs = [0.16, 0.32, 0.48, 0.64, 0.8].map((t, i) => {
      const [px, pz] = [x * (1 - t), z * t];
      const L = Math.hypot(x, z);
      const [nx, nz] = [(z / L) * 0.045, (x / L) * 0.045];
      return seg(`rg${i}`, [px - nx, pz - nz], [px + nx, pz + nz], { w: 2, pen: 'g' });
    });
    const pane = planePane('s', { A: [0, z], B: [x, 0], C: [0, 0] }, '壁に立てかけたはしごの図（A がはしごの上、B が下、C は壁の下）', {
      body: [
        poly('wall', [[-0.12, 0], [0, 0], [0, z * 1.14], [-0.12, z * 1.14]], { pen: 'g', fill: 0.22, line: false }),
        seg('wl', [0, 0], [0, z * 1.14], { w: 2.4 }),
        seg('gr', [-0.12, 0], [x * 1.25, 0], { w: 2.4 }),
        ...rungs,
      ],
      ext: [[-0.12, 0], [x * 1.25, 0], [0, z * 1.14]],
    });
    const mk = (): Fig => new Fig(pane, { lines: { AB: { pen: 'b', w: 3.4 } }, labs: { BC: { v: d.s, pen: 'a' }, ...(byL ? { AB: { v: g.s, pen: 'b' as const } } : { AC: { v: g.s, pen: 'c' as const } }) } });
    const wt = byL ? '高さ' : '長さ';
    return {
      text: `壁から${T(d)}mはなしたはしごの${wt}`,
      ask: { text: `はしごを、下のはしが壁から ${M(d.s)} m はなれるように立てかけた。${byL ? `はしごの長さは ${M(g.s)} m。はしごの上のはしは、地面から何 m の高さにある？` : `はしごの上のはしは、地面から ${M(g.s)} m の高さにある。はしごの長さは何 m？`}` },
      start: byL ? 'はしごがとどく高さを求める' : 'はしごの長さを求める',
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(byL ? `#a{BC=${d.s}}," "#b{AB=${g.s}}` : `#a{BC=${d.s}}," "#c{AC=${g.s}}`), { label: '問題の図', goal: byL ? 'はしごがとどく高さを求める' : 'はしごの長さを求める', desc: '横から見て、はしごと壁と地面を、線でかく', fig: f.solo() });
        const x = take(b, f, {
          legs: ['BC', 'AC'],
          hyp: 'AB',
          v: byL ? { BC: d, AB: g } : { BC: d, AC: g },
          goal: 'はしご・壁・地面で、直角三角形を見つける',
          desc: 'はしご $AB$ は、直角の向かいにあるので斜辺',
          say: '壁と地面は垂直。$△ACB$ は、$∠C=90°$ の直角三角形',
          why: why('なぜ、直角三角形になるの？', '壁は地面に**垂直**に立っている。だから、壁と地面の間の角は $90°$。', [{ fig: f.solo({ rights: ['ACB'], labs: { AB: null, BC: null, AC: null } }), note: '身のまわりの問題では、まず「どこが直角か」をさがす' }]),
          quiz: choose('この直角三角形の斜辺は、どれ？', 'はしご $AB$', [['壁の $AC$', '壁と地面の間が直角。その向かいにあるのは、どれかな'], ['地面の $BC$', '壁と地面の間が直角。その向かいにあるのは、どれかな']]),
        });
        const [h, l] = byL ? [x, g] : [g, x];
        return fits(b.done({ answer: meter(x.s), check: `2乗でくらべる。高さとはなれは $${powMx(h.s)}+${powMx(d.s)}=${nMx(sqOf(l), decOf(l, h, d))}$、はしごは $${powMx(l.s)}=${nMx(sqOf(l), decOf(l, h, d))}$。同じになる！`, doneGoal: byL ? 'とどく高さが求まった！' : 'はしごの長さが求まった！' }));
      },
    };
  },
};

/* ---- 地図と標高 ---- */

const map: Part1 = {
  kind: {
    k: 'map',
    name: '地図と標高差',
    group: '身のまわり',
    sub: '縮尺と高さのちがいから',
    form: '縮尺が{a}の地図で、2地点の間は {0} cm。\n標高は {1} m と {2} m。2地点の実際のきょりは？',
    f: [F1('地図の長さ'), F1('低いほうの標高'), F1('高いほうの標高')],
    o: [{ name: '縮尺', items: [{ v: '25000', t: '25000分の1' }, { v: '50000', t: '50000分の1' }, { v: '10000', t: '10000分の1' }] }],
    ex: [vals('map', [4.8, 200, 700], ['25000']), vals('map', [1.6, 350, 440], ['25000']), vals('map', [3, 100, 300], ['10000'])],
    note: '道の曲がりは考えず、まっすぐ結んだきょり',
  },
  read(v): Job {
    const c = rLen(v, 0, '地図の長さ', { max: 99 });
    const lo = rLen(v, 1, '標高', { max: 9000, zero: true }),
      hi = rLen(v, 2, '標高', { max: 9000, zero: true });
    const [cq, a, z] = [ratOf(c, '地図の長さ'), ratOf(lo, '標高'), ratOf(hi, '標高')];
    const s = Number(v.o[0]);
    const dq = Q(z.n * a.d - a.n * z.d, z.d * a.d);
    if (dq.n <= 0) throw new UserError('2つめの標高は、1つめの標高より高くしてください（同じ高さなら、地図のきょりがそのまま答えになります）');
    const dec = decOf(c, lo, hi);
    const mk0 = (q: ReturnType<typeof Q>): Len => fin(nMx(q, false)).v.length ? { v: fin(nMx(q, false)).v, s: nMx(q, dec) } : fin('1');
    const w = mk0(Q(cq.n * s, cq.d * 100)),
      h = mk0(dq);
    const cmS = nMx(Q(cq.n * s, cq.d), dec);
    const m = Math.max(N(w), N(h));
    const [x, y] = [Math.max(N(w) / m, 0.5), Math.max(N(h) / m, 0.36)];
    const pane = planePane('s', { A: [0, 0], B: [x, y], C: [x, 0], 'A′': [0, -0.26], 'B′': [x, -0.26] }, '上は、横から見た2地点 A・B。下は、地図の上の A と B', {
      body: [
        poly('hill', [[-0.1, 0], [0, 0], [x * 0.3, y * 0.2], [x * 0.62, y * 0.72], [x, y], [x + 0.1, y * 0.86], [x + 0.1, 0]], { pen: 'c', fill: 0.12, line: false }),
        poly('mapp', [[-0.12, -0.38], [x + 0.12, -0.38], [x + 0.12, -0.14], [-0.12, -0.14]], { pen: 'g', fill: 0.14, w: 1.4 }),
        seg('ma', [0, 0], [0, -0.26], { pen: 'g', w: 1.2, dash: true }),
        seg('mb', [x, 0], [x, -0.26], { pen: 'g', w: 1.2, dash: true }),
        dotp('n-a', [0, -0.26]),
        dotp('n-b', [x, -0.26]),
      ],
      ext: [[-0.12, -0.38], [x + 0.12, y]],
    });
    const mk = (): Fig => new Fig(pane, { names: 'ABC', dots: 'AB', lines: { AB: { pen: 'b', w: 2.8 }, AC: { pen: 'a', w: 2 }, BC: { pen: 'c', w: 2 }, 'A′B′': { pen: 'k', w: 2 } }, labs: { 'A′B′': { v: `${c.s}'cm'` } } });
    return {
      text: `縮尺${s}分の1の地図で${T(c)}cmの2地点の実際のきょり`,
      ask: { text: `縮尺が $${s}$ 分の1の地図で、地点 $A$ と地点 $B$ の間の長さは ${M(c.s)} cm。標高は、$A$ が ${M(lo.s)} m、$B$ が ${M(hi.s)} m。$A$ と $B$ を、まっすぐ結んだきょりを求めよう。` },
      start: '2地点の、実際のきょりを求める',
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`"地図 "${c.s}'cm'," 標高 "${lo.s}'m'"、"${hi.s}'m'`), { label: '問題の図', goal: '2地点の、実際のきょりを求める', desc: '地図の長さは、真上から見た水平なきょり。山を横から見た図で考える', fig: f.solo() });
        b.group({ label: '水平なきょりを求める', goal: '地図の長さを、実際のきょりになおす', desc: `実際の水平なきょりは $${w.s}$ m`, quiz: chooseVal('$AC$ は、実際には何 m？', `$${w.s}'m'$`, [[`$${cmS}'m'$`, 'それは cm で表した数。m になおそう'], [`$${nMx(Q(cq.n * s, cq.d * 1000), dec)}'m'$`, '$1\'m\'=100\'cm\'$ だよ'], [`$${nMx(Q(cq.n * s, cq.d * 10), dec)}'m'$`, '$1\'m\'=100\'cm\'$ だよ。10 でわっていないかな']]) });
        b.step(ctr(`${c.s}×${s}=${cmS}" (cm)"`), { label: '縮尺をかける', desc: `地図は、実際の長さを $${s}$ 分の1にちぢめたもの。だから $${s}$ 倍する`, fresh: true, fig: f.solo({ lines: { 'A′B′': { pen: 'a', w: 3.6, hot: true } } }), why: why('なぜ、地図の長さは水平なきょりなの？', '地図は、土地を**真上**から見てちぢめた図。坂のかたむきは、地図の長さには入っていない。', [{ fig: f.solo({ lines: { 'A′B′': { pen: 'a', w: 3.4 }, AC: { pen: 'a', w: 3.4 } }, labs: { 'A′B′': null } }), note: '$A$・$B$ を真下におろすと、地図の上の点になる。地図の長さは $AC$ と同じ' }]) });
        b.step(eq('#a{AC}', `${cmS}'cm'=${w.s}'m'`), { label: 'm になおす', desc: '$100$ でわる。標高と単位をそろえておく', fig: f.set({ labs: { 'A′B′': null, AC: { v: w.s, pen: 'a' } } }).solo({ lines: { AC: { pen: 'a', w: 3.4, hot: true } } }) });
        b.add(eq('#c{BC}', `${hi.s}-${lo.s}=${h.s}`), { label: '標高の差を求める', goal: '2地点の、高さのちがいを求める', desc: `$BC$ は、$A$ と $B$ の標高の差`, fresh: true, fig: f.set({ labs: { BC: { v: h.s, pen: 'c' } } }).solo({ lines: { BC: { pen: 'c', w: 3.4, hot: true } } }), quiz: chooseVal('高さ $BC$ は、何 m？', M(h.s), [[M(hi.s), 'それは $B$ の標高。海面からの高さだよ'], [M(nMx(Q(z.n * a.d + a.n * z.d, z.d * a.d), dec)), 'たすのではなく、ちがいを求めよう']]) });
        const x1 = take(b, f, { legs: ['AC', 'BC'], hyp: 'AB', v: { AC: w, BC: h }, goal: '2地点を結ぶ線が斜辺の、直角三角形を見つける', desc: '$AC$ は水平、$BC$ は垂直。だから $∠C=90°$', say: '$△ACB$ は、$∠C=90°$ の直角三角形', quiz: choose('$A$ と $B$ のきょりは、直角三角形のどの辺？', '斜辺', [['直角をはさむ辺', '直角は、水平な線と垂直な線の間にあるよ'], ['どの辺でもない', '$A$・$B$・$C$ を結んだ三角形を見てみよう']]) });
        return fits(b.done({ answer: meter(x1.s), check: `2乗でくらべる。$${powMx(w.s)}+${powMx(h.s)}=${nMx(sqOf(x1), dec)}$ で、$${powMx(x1.s)}$ と同じ！ ${ap(N(x1))} m なので、水平なきょり ${M(w.s)} m より少し長い`, doneGoal: '実際のきょりが求まった！' }));
      },
    };
  },
};

/* ---- 見わたせるきょり ---- */

/** 小数を、よけいな 0 をつけずに書く */
const D = (x: number, d: number): string => String(Math.round(x * 10 ** d) / 10 ** d);
const see: Part1 = {
  kind: {
    k: 'see',
    name: '見わたせるきょり',
    group: '身のまわり',
    sub: '地球を球と見て考える',
    form: '地球を半径 {a} km の球とみると、\n高さ {0} m の所から見える、いちばん遠い所までは？',
    f: [{ name: '高さ', keys: [], ops: '.', size: 's' }],
    o: [{ name: '地球の半径', items: [{ v: '6400', t: '6400' }, { v: '6378', t: '6378' }] }],
    ex: [vals('see', [634], ['6378']), vals('see', [3776], ['6400']), vals('see', [20], ['6400'])],
    note: '答えは、およその数になる。634 m は東京スカイツリー、3776 m は富士山の高さ',
  },
  read(v): Job {
    const m = rLen(v, 0, '高さ', { max: 9000 });
    const mq = ratOf(m, '高さ');
    if (mq.n / mq.d < 1) throw new UserError('高さは、1 m 以上にしてください');
    if (10 % mq.d) throw new UserError('高さは、小数第1位までの数にしてください');
    const R = Number(v.o[0]);
    const h = mq.n / mq.d / 1000,
      hs = D(h, 4);
    const op = D(R + h, 4),
      sum = D(2 * R + h, 4);
    const e2 = (2 * R + h) * h;
    const p2 = D(e2, 1);
    const x = Math.sqrt(e2);
    const xs = (Math.round(x * 10) / 10).toFixed(1);
    /* 高さは、見えるように大きくかく */
    const k = 1.42;
    const t = Math.acos(1 / k);
    const pane = planePane('s', { O: [0, 0], P: [0, k], Q: [Math.sin(t), Math.cos(t)] }, '地球を円で表し、高い所 P から、地球にふれる線 PQ を引いた図（高さは、大きくかいてある）', {
      body: [circ('earth', [0, 0], 1, { pen: 'a', fill: 0.12, w: 2.4 }), seg('tw', [0, 1], [0, k], { pen: 'd', w: 5 })],
      ext: [[-1, 0], [1, 0], [0, -1], [0, k]],
    });
    const mk = (): Fig => new Fig(pane, { dots: 'OPQ', lines: { OQ: { pen: 'a', w: 2.4 }, PQ: { pen: 'c', w: 2.8 }, OP: { pen: 'b', w: 2.4 } }, labs: { OQ: { v: String(R), pen: 'a' } } }, { mar: [42, 20, 42, 8] });
    return {
      text: `高さ${T(m)}mから見わたせるきょり`,
      ask: { text: `地球を、半径 $${R}$ km の球とみる。高さ ${M(m.s)} m の所 $P$ から見える、いちばん遠い地点 $Q$ までのきょりは、およそ何 km？ 小数第1位まで求めよう。` },
      start: 'いちばん遠い地点までのきょりを求める',
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`"高さ "${m.s}'m'," 半径 "${R}'km'`), { label: '問題の図', goal: 'いちばん遠い地点までのきょりを求める', desc: '$P$ から地球にふれるように引いた線の、ふれる点 $Q$ が、いちばん遠い所', fig: f.solo() });
        b.add(ctr(`${m.s}'m'=${hs}'km'`), { label: '単位を km にそろえる', goal: '高さを km になおす', desc: '$1000$ m が $1$ km。だから $1000$ でわる', fresh: true, fig: f.solo({ lines: { OP: null } }), quiz: chooseVal(`${M(m.s)} m は、何 km？`, `$${hs}'km'$`, [[`$${D(h * 10, 4)}'km'$`, '100 でわっていないかな。1 km は 1000 m だよ'], [`$${m.s}'km'$`, 'm のままになっているよ。地球の半径の km とそろえよう']]) });
        f.n++;
        const p = puller(f, { legs: ['OQ', 'PQ'], hyp: 'OP' }, 1, Math.tan(t));
        b.group({ label: '直角三角形を見つける', goal: '半径と、見える線が作る直角三角形を見つける', desc: '$∠Q=90°$ で、斜辺は $OP$', quiz: choose('$△OQP$ の直角は、どこ？', '$∠Q$', [['$∠O$', '$O$ は地球の中心。$OP$ と $OQ$ の間の角は、とがっているね'], ['$∠P$', '見える線が地球にふれる点は、どこかな']]) });
        b.step(say('接線と半径は垂直。$△OQP$ は、$∠Q=90°$ の直角三角形'), { label: '直角三角形を見つける', desc: '$PQ$ は、点 $Q$ で円にふれる線（接線）', fresh: true, fig: p.find(), why: whyTangent('O', 'Q', '円の**接線**は、ふれる点を通る半径に**垂直**。') });
        b.group({ label: '斜辺の長さを出す', goal: '地球の中心から $P$ までの長さを求める', desc: '地球の半径に、高さをたす', quiz: chooseVal('斜辺 $OP$ は、何 km？', `$${op}'km'$`, [[`$${hs}'km'$`, 'それは、地面から $P$ まで。$O$ は地球の中心だよ'], [`$${R}'km'$`, 'それは $OQ$。$P$ は、地面より高い所にあるよ'], [`$${D(R + mq.n / mq.d, 4)}'km'$`, 'm のままの数をたしていないかな。km にそろえた高さを使おう']]) });
        b.step(eq('#b{OP}', `${R}+${hs}=${op}`), { label: '斜辺の長さを出す', desc: '地球の半径に、高さをたす', fresh: true, why: why('なぜ、半径に高さをたすの？', '$O$ は地球の**中心**。中心から地面までが半径、その上に、$P$ までの高さがのっている。', [{ fig: f.solo({ labs: { OQ: null }, dots: 'OP' }), note: `中心から地面までが $${R}$ km、地面から $P$ までが $${hs}$ km。1本の線の上にならんでいる` }, { text: `高さを m のままたすと、$${R}+${m.s}$ となって、$P$ が宇宙の高さになってしまう。たす前に、単位をそろえよう。` }]), ms: 1100, fig: p.show({ OQ: String(R), PQ: { v: '?', hot: true }, OP: { v: op, size: 12 } }) });
        b.group({ label: '三平方の定理を使う', goal: '$PQ$ の2乗を求める', desc: `$PQ^2$ は、およそ $${p2}$`, quiz: chooseVal('$PQ$ を求める式は、どれ？', M(`PQ^2=${op}^2-${R}^2`), [[M(`PQ^2=${op}^2+${R}^2`), '$OP$ が斜辺。$PQ^2$ は、差になるよ'], [M(`PQ=${op}-${R}`), 'それは、地面から $P$ までの高さ。長さの差ではなく、2乗の差だよ']]) });
        b.step(eq('#c{PQ^2}', `#b{${op}^2}-#a{${R}^2}`), { label: '辺の長さを当てはめる', desc: '斜辺の2乗から、ほかの辺の2乗をひく', fresh: true, fig: p.show({ OQ: String(R), PQ: { v: 'PQ^2', hot: true }, OP: { v: op, size: 12 } }) });
        b.step(eq('#c{PQ^2}', `(${op}+${R})×(${op}-${R})`), { label: '因数分解する', desc: '$a^2-b^2=(a+b)(a-b)$ を使うと、計算がらくになる', why: why('なぜ、因数分解するの？', '大きい数を2乗するのは大変。**和と差の積**にすると、差のほうが小さい数になる。', [{ lines: [ctr(`${op}+${R}=${sum}`), ctr(`${op}-${R}=${hs}`)], note: '差は、地面から $P$ までの高さそのもの' }]) });
        b.step(eq('#c{PQ^2}', `${sum}×${hs}`), { label: '和と差を計算する', desc: 'あとは、かけ算が1回だけ' });
        const ex = near(e2, Number(p2));
        b.step([eq('#c{PQ^2}', p2, ex ? '=' : '≒')], { label: 'かけ算をする', desc: ex ? '電卓を使ってよい' : '電卓を使ってよい。小数第1位までの、およその数にした（≒ は「ほぼ等しい」）' });
        b.add([eq('#c{PQ}', `√{${p2}}≒${xs}`, ex ? '=' : '≒')], { label: '正の平方根をとる', goal: '電卓で、およその長さを求める', desc: '電卓の √ のキーで、およその値を出す', fig: p.show({ OQ: String(R), PQ: { v: xs, hot: true }, OP: { v: op, size: 12 } }), quiz: chooseVal('$PQ$ は、およそ何 km？', `およそ $${xs}'km'$`, [[`およそ $${D(e2 / 2, 1)}'km'$`, '√ は、半分にすることではないよ'], [`およそ $${p2}'km'$`, 'それは2乗した数。長さになおそう']]) });
        return fits(b.done({ answer: `およそ $${xs}'km'$`, check: `$${xs}^2$ は、およそ $${D(Number(xs) ** 2, 0)}$。$PQ^2$（およそ $${D(e2, 0)}$）とほぼ同じ`, doneGoal: '見わたせるきょりが求まった！' }));
      },
    };
  },
};

export const LIFES: Part1[] = [lad, map, see];
