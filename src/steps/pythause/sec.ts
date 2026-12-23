/* 切り口：直方体・立方体を平面で切った切り口の面積、頂点から平面までのきょり。 */
import { choose, steps, why } from '../../kit/build.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import type { P3 } from '../../figure/solid.ts';
import { askTri, calcG, chooseVal, cm, cm2, ctr, eq, fin, fits, hypOf, legOf, lenOf, M, N, nMx, plain, powMx, quick, rLen, say, sqOf, T, take, vals, type Builder, type Job, type Len, type Part1 } from './base.ts';
import { RootCalc } from '../../kit/roots.ts';
import { boxFig, mid } from './diag.ts';
import { Fig, planePane, poly, type Look, type P2, type Scene } from './fig.ts';
import { F1, halfOf } from './pyr.ts';
import { whyPerp, whyTwoWays } from './whys.ts';
import { rdiv } from '../../math/radical.ts';

const CUT = { pen: 'e' as const, fill: 0.24 };
/** 切り口を光らせて、平面の図として横に取り出す。そのあとは、切り口の図だけを見る */
function pull(b: Builder, f: Fig, o: { p: string; flat: Record<string, P2>; names?: string; labs: Look['labs']; label: string; goal: string; desc: string; say: string; why?: Why; quiz?: Quiz | Quiz[]; shape: string }): Fig {
  const pane = planePane('q', o.flat, `切り口の${o.shape}を、正面から見た図`);
  const fl: Look = { names: o.names, fills: [{ id: 'cut', p: o.p, ...CUT }], labs: o.labs };
  b.add(say(o.say), {
    label: o.label,
    goal: o.goal,
    desc: o.desc,
    fresh: true,
    ms: 1200,
    fig: f.duo({ dim: true, labs: Object.fromEntries(Object.keys(f.look.labs ?? {}).map((k) => [k, null])), lines: {}, fills: [{ id: 'cut0', p: o.p, pen: 'e', fill: 0.12 }] }, pane, fl),
    ...(o.why ? { why: o.why } : {}),
    ...(o.quiz ? { quiz: o.quiz } : {}),
  });
  const g = new Fig(pane, fl);
  g.n = f.n;
  return g;
}
const NAMES: Record<string, string> = { tri: '3点 B、D、E', trap: 'B、D と、EF・EH の中点', rhom: 'A、G と、BF・DH の中点', rect: '4点 A、B、G、H' };
const SHAPE = { tri: '三角形', trap: '台形', rhom: 'ひし形', rect: '長方形' } as const;
type C = keyof typeof SHAPE;

/** 上の面の対角線 BD */
const topBD = (b: Builder, f: Fig, a: Len, cut: Look, first: string, side: boolean = true): Len =>
  take(b, f, {
    legs: ['AB', 'AD'],
    hyp: 'BD',
    v: { AB: a, AD: a },
    goal: `${side ? '切り口の辺' : '上の面の対角線'} $BD$ を、斜辺にもつ直角三角形を見つける`,
    desc: first,
    say: '上の面は正方形。$△ABD$ は、$∠A=90°$ の直角三角形',
    look: cut,
    quiz: askTri('BD', 'ABD', [
      side ? ['BDE', '$BDE$ は、ななめの面の三角形。直角があるとは言えないよ'] : ['BCG', '$BCG$ は右の面の三角形。$D$ が入っていないよ'],
      ['ABE', '$ABE$ は手前の面の三角形。$D$ が入っていないよ'],
    ]),
  });
const faceWhy = (t: string, side: string): Why =>
  why('なぜ、切り口の辺を面の上で考えるの？', '切り口の辺は、かならず**立体のどれかの面の上**にある。だから、その面の中の直角三角形で、長さが出せる。', [{ text: `$${side}$ は、${t} の上の線。面は長方形なので、かどの角は $90°$。` }, { lines: [ctr('"切り口の辺 → のっている面 → 直角三角形"')], note: 'この順でさがすと、見つけやすい' }]);

const sec: Part1 = {
  kind: {
    k: 'sec',
    name: '切り口の面積',
    group: '切り口・球',
    sub: '三角形・台形・ひし形・長方形',
    form: '底面が1辺 {0} cm の正方形、高さ {1} cm の直方体を、\n{a} を通る平面で切る。切り口の面積は？',
    f: [F1('底面の1辺'), F1('高さ')],
    o: [{ name: '通る点', items: (Object.keys(NAMES) as C[]).map((v) => ({ v, t: NAMES[v] })) }],
    ex: [vals('sec', [4, 4], ['tri']), vals('sec', [4, 4], ['trap']), vals('sec', [6, 6], ['rhom']), vals('sec', [4, 3], ['rect']), vals('sec', [6, 4], ['tri'])],
    note: '上の面が $ABCD$、$A$ の真下が $E$。立方体なら、2つの欄に同じ数を入れる',
  },
  read(v): Job {
    const a = rLen(v, 0, '底面の1辺'),
      h = rLen(v, 1, '高さ'),
      c = v.o[0] as C;
    const cube = N(a) === N(h);
    const nm = cube ? '立方体' : '直方体';
    const shape0 = { tri: 'BDE', trap: 'BDNM', rhom: 'AMGN', rect: 'ABGH' }[c];
    /* ひし形の切り口は、いつもの向きだと真横から見ることになり、線のようにつぶれる。上のほうから見る */
    const mk = (): Fig =>
      boxFig(N(a), N(a), N(h), { names: `ABCDEFGH${c === 'trap' || c === 'rhom' ? 'MN' : ''}`, labs: { [c === 'trap' ? 'FG' : 'EF']: a.s, ...(cube ? {} : { CG: h.s }) } }, (p): Record<string, P3> => (c === 'trap' ? { M: mid(p.E, p.F), N: mid(p.E, p.H) } : c === 'rhom' ? { M: mid(p.B, p.F), N: mid(p.D, p.H) } : {}), nm, c === 'rhom' ? { yaw: -36, pitch: 34 } : undefined);
    const cut: Look = { fills: [{ id: 'cut', p: shape0, ...CUT }] };
    const pt = { tri: '3点 $B$、$D$、$E$ を通る平面で切る', trap: '辺 $EF$、$EH$ の中点をそれぞれ $M$、$N$ とし、4点 $B$、$D$、$N$、$M$ を通る平面で切る', rhom: '辺 $BF$、$DH$ の中点をそれぞれ $M$、$N$ とし、4点 $A$、$M$、$G$、$N$ を通る平面で切る', rect: '4点 $A$、$B$、$G$、$H$ を通る平面で切る' }[c];
    const size = cube ? `1辺が ${M(a.s)} cm の立方体` : `底面が1辺 ${M(a.s)} cm の正方形で、高さが ${M(h.s)} cm の直方体`;
    return {
      text: `${cube ? `1辺${T(a)}の立方体` : `${T(a)}・${T(a)}・${T(h)}の直方体`}の切り口（${SHAPE[c]}）の面積`,
      ask: { text: `${size} $ABCDEFGH$ がある。${pt}。切り口の面積を求めよう。` },
      start: '切り口の面積を求める',
      pic: () => mk().solo(cut),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(cube ? `AB=AD=AE=${a.s}` : `AB=AD=${a.s}," "AE=${h.s}`), { label: '問題の図', goal: '切り口の面積を求める', desc: c === 'rhom' ? '#e{赤い所} が切り口。まず、2つの対角線 $MN$ と $AG$ の長さを調べる' : '#e{赤い所} が切り口。まず、まわりの辺の長さを、それぞれの面の上で調べる', fig: f.solo(cut) });
        const done = (S: Len, check: string) => fits(b.done({ answer: cm2(S.s), check, doneGoal: '切り口の面積が求まった！' }));

        if (c === 'rect') {
          const bg = take(b, f, {
            legs: ['BC', 'CG'],
            hyp: 'BG',
            v: { BC: a, CG: h },
            goal: '切り口の辺 $BG$ を、斜辺にもつ直角三角形を見つける',
            desc: '$BG$ は、右の面 $BCGF$ の対角線',
            say: '右の面は長方形。$△BCG$ は、$∠C=90°$ の直角三角形',
            look: cut,
            why: faceWhy('右の面 $BCGF$', 'BG'),
            quiz: askTri('BG', 'BCG', [['ABG', '$AG$ の長さが、まだ分からないよ。長さが2つ分かっている三角形をさがそう'], ['ABC', '$ABC$ は上の面の三角形。$G$ が入っていないよ']]),
          });
          const g = pull(b, f, {
            p: shape0, shape: '長方形',
            flat: { A: [0, N(bg)], B: [N(a), N(bg)], G: [N(a), 0], H: [0, 0] },
            labs: { AB: a.s, BG: bg.s },
            label: '切り口を取り出す', goal: '切り口が、どんな四角形かをたしかめる',
            desc: '$AB$ は右の面に垂直なので、$∠ABG=90°$。切り口は長方形',
            say: `切り口 $ABGH$ は、$AB=${a.s}$、$BG=${bg.s}$ の長方形`,
            why: whyPerp('AB', 'B', 'BG'),
            quiz: choose('切り口 $ABGH$ は、どんな四角形？', '長方形', [['正方形', '$AB$ と $BG$ の長さは、同じかな'], ['ひし形', '4つの辺の長さは、みんな同じかな'], ['台形', '$AB$ と $HG$ は平行。$AH$ と $BG$ は、どうかな']]),
          });
          const S = calcG(b, `${a.s}×${bg.s}`, { label: '面積を求める', goal: '長方形の面積を求める', first: 'たて×よこ', left: '\\S', unit: "'cm'^2", q: '切り口の面積は、どれ？', ng: [[`${a.s}×${h.s}`, '右の面のたての長さではなく、対角線 $BG$ を使うよ'], [`[1/2]×${a.s}×${bg.s}`, '三角形ではないよ。長方形の面積の式を思い出そう']], fig: g.solo() });
          return done(S, `切り口の対角線 $AG$ の2乗を、2通りで出す。長方形 $ABGH$ で $${powMx(a.s)}+${powMx(bg.s)}=${nMx(sqOf(hypOf(a, bg)))}$、もとの立体で $${powMx(a.s)}+${powMx(a.s)}+${powMx(h.s)}=${nMx(sqOf(hypOf(a, bg)))}$。同じになる！`);
        }

        if (c === 'rhom') {
          const bd = topBD(b, f, a, { ...cut, lines: { MN: { pen: 'c', w: 2.6, dash: true } } }, '切り口の対角線 $MN$ は、上の面の対角線 $BD$ と平行で、同じ長さ', false);
          b.add(eq('MN', `BD=${bd.s}`), {
            label: '等しい長さをうつす', goal: '切り口の1つめの対角線 $MN$ の長さを決める',
            desc: '$BM$ と $DN$ は平行で、どちらも高さの半分。だから、$BD$ と $MN$ は同じ長さ', fresh: true,
            fig: f.set({ labs: { BD: null, MN: { v: bd.s, pen: 'c' } }, lines: { MN: { pen: 'c', w: 2.8 } } }).solo(cut),
            why: why('なぜ、MN と BD は同じ長さなの？', '四角形 $BDNM$ は、**長方形**。向かい合う辺だから、長さが等しい。', [{ text: '$BM$ と $DN$ は、どちらも底面に垂直な辺の上にあって、長さは高さの半分ずつ。だから、$BDNM$ は長方形になる。' }, { lines: [ctr('BM=DN'), ctr('BM//DN')], note: '1組の向かい合う辺が平行で、長さが等しい' }]),
          });
          const eg = bd;
          f.set({ labs: { EG: { v: eg.s, pen: 'a' } }, lines: { BD: null } });
          const ag = quick(b, f, { legs: ['EG', 'AE'], hyp: 'AG', v: { EG: eg, AE: h }, label: 'もう1つの対角線を求める', goal: '切り口の2つめの対角線 $AG$ の長さを求める', desc: `$AG$ は${nm}の対角線。底面の $EG$ は $BD$ と同じ $${eg.s}$ で、$∠E=90°$`, why: whyPerp('AE', 'E', 'EG') });
          const [p, q] = [N(ag) / 2, N(bd) / 2];
          const g = pull(b, f, {
            p: shape0, shape: 'ひし形',
            flat: { A: [-p, 0], M: [0, -q], G: [p, 0], N: [0, q] },
            labs: { AG: { v: ag.s, pen: 'b' }, MN: { v: bd.s, pen: 'c' } },
            label: '切り口を取り出す', goal: '切り口が、どんな四角形かをたしかめる',
            desc: `4つの辺は、どれも、2辺が $${a.s}$ と $${halfOf(h).s}$ の直角三角形の斜辺。だから、長さが等しい`,
            say: '切り口 $AMGN$ は、4つの辺が等しい、ひし形',
            quiz: choose('切り口 $AMGN$ は、どんな四角形？', 'ひし形', [['正方形', '2つの対角線の長さは、同じかな。正方形なら等しくなるよ'], ['長方形', '長方形なら、対角線の長さが等しいはず。くらべてみよう'], ['台形', '平行な辺は1組だけかな。4つの辺の長さも調べよう']]),
          });
          g.set({ lines: { AG: { pen: 'b', w: 2.8 }, MN: { pen: 'c', w: 2.8 } } });
          const S = calcG(b, `[1/2]×${ag.s}×${bd.s}`, { label: '面積を求める', goal: 'ひし形の面積を求める', first: 'ひし形の面積は、対角線×対角線÷2', left: '\\S', unit: "'cm'^2", q: '切り口の面積は、どれ？', ng: [[`${ag.s}×${bd.s}`, 'それは、ひし形をかこむ長方形の面積。ひし形は、その半分だよ'], [powMx(hypOf(a, halfOf(h)).s), '1辺を2乗してよいのは、正方形だけだよ']], fig: g.solo(), why: why('なぜ、対角線の積の半分なの？', '対角線にそって平行な線を引くと、ひし形をかこむ**長方形**ができる。ひし形は、そのちょうど半分。', [{ fig: rhomWhy(p, q), note: '外の4つの三角形は、中の4つの三角形と合同' }]) });
          return done(S, `1辺の2乗を、2通りで出す。ひし形の対角線の半分どうしで $${powMx(halfOf(ag).s)}+${powMx(halfOf(bd).s)}=${nMx(sqOf(hypOf(halfOf(ag), halfOf(bd))))}$、手前の面で $${powMx(a.s)}+${powMx(halfOf(h).s)}=${nMx(sqOf(hypOf(a, halfOf(h))))}$。同じになる！`);
        }

        /* 三角形 BDE と、台形 BDNM */
        const bd = topBD(b, f, a, cut, '$BD$ は、上の面の対角線');
        const m = halfOf(a);
        if (c === 'tri') {
          let be = bd;
          if (cube)
            b.add(ctr(`BD=DE=EB=${bd.s}`), { label: 'ほかの辺も調べる', goal: '切り口の、残りの2辺の長さを決める', desc: '$BE$ も $DE$ も、合同な正方形の対角線。だから、3辺が等しい', fresh: true, fig: f.solo({ ...cut, labs: { BE: { v: bd.s, pen: 'b' }, DE: { v: bd.s, pen: 'b' } } }), why: faceWhy('手前の面 $ABFE$', 'BE'), quiz: choose('切り口の $△BDE$ は、どんな三角形？', '正三角形', [['直角三角形', '3つの辺の長さを、1つずつ考えてみよう'], ['直角二等辺三角形', '$BE$ と $DE$ も、合同な正方形の対角線だよ']]) });
          else be = quick(b, f, { legs: ['AB', 'AE'], hyp: 'BE', v: { AB: a, AE: h }, label: '残りの辺を求める', goal: '切り口の辺 $BE$ の長さを、手前の面で求める', desc: '$△ABE$ は $∠A=90°$ の直角三角形。$DE$ も、同じ長さになる', why: faceWhy('手前の面 $ABFE$', 'BE'), look: cut });
          const { em, S } = triArea(b, f, bd, be, cube);
          return done(S, `高さ $EM$ を、立体の中でも求めてみる。$△AEM$ は $∠A=90°$ で、$AM=${halfOf(bd).s}$、$AE=${h.s}$。$${powMx(halfOf(bd).s)}+${powMx(h.s)}=${nMx(sqOf(em))}$ で、$EM^2$ と同じ！`);
        }
        const mn = halfOf(bd);
        b.add(eq('MN', `[1/2]BD=${mn.s}`), { label: '中点を結ぶ線を使う', goal: '切り口の、下の辺 $MN$ の長さを求める', desc: `$M$・$N$ は $EF$・$EH$ の中点。$MN$ は、$FH$（$BD$ と同じ長さ）の半分`, fresh: true, fig: f.set({ labs: { MN: { v: mn.s, pen: 'a' } } }).solo(cut), why: why('なぜ、半分になるの？', '三角形の2辺の**中点を結ぶ線**は、残りの辺と平行で、長さは半分（中点連結定理）。', [{ lines: [ctr('△EFH'), ctr('MN//FH'), ctr(`MN=[1/2]×${bd.s}=${mn.s}`)], note: '$FH$ は $BD$ の真下にあって、同じ長さ' }]), quiz: chooseVal('$MN$ の長さは、どれ？', M(mn.s), [[M(bd.s), '$MN$ は $BD$ と平行だけれど、図で見ると短いね'], [M(m.s), 'それは $EM$ の長さ。$△EMN$ の、どの辺を求めたいかな']]) });
        const bf = h;
        f.set({ labs: { MN: null, FM: { v: m.s, pen: 'a' }, BF: { v: bf.s, pen: 'c' }, ...(cube ? {} : { CG: null }) } });
        const bm = quick(b, f, { legs: ['FM', 'BF'], hyp: 'BM', v: { FM: m, BF: bf }, label: 'ななめの辺を求める', goal: '切り口の辺 $BM$ の長さを、手前の面で求める', desc: `$△BFM$ は $∠F=90°$ の直角三角形。$FM$ は1辺の半分で $${m.s}$`, why: faceWhy('手前の面 $ABFE$', 'BM'), look: cut });
        const k = fin(`(${bd.s}-${mn.s})÷2`);
        const hh = legOf(bm, k);
        const [u, w, z] = [N(bd) / 2, N(mn) / 2, N(hh)];
        const g = pull(b, f, {
          p: shape0, shape: '台形', names: 'BDNM',
          flat: { B: [-u, z], D: [u, z], N: [w, 0], M: [-w, 0], K: [-w, z] },
          labs: { DK: null, BD: bd.s, MN: mn.s, BM: bm.s },
          label: '切り口を取り出す', goal: '切り口が、どんな四角形かをたしかめる',
          desc: '$BD//MN$ で、$BM=DN$。左右の形が同じ台形になる',
          say: '切り口 $BDNM$ は、$BM=DN$ の台形',
          quiz: choose('切り口 $BDNM$ は、どんな四角形？', '台形', [['長方形', '$BD$ と $MN$ の長さは、同じかな'], ['ひし形', '4つの辺の長さは、みんな同じかな']]),
        });
        b.add(eq('BK', `(${bd.s}-${mn.s})÷2=${k.s}`), { label: '台形に垂線を引く', goal: '高さを出すために、直角三角形を作る', desc: '$M$ から $BD$ に垂線 $MK$ を引く。左右の出っぱりは同じなので、差の半分が $BK$', fresh: true, fig: g.set({ names: 'BDNMK', labs: { BK: { v: k.s, pen: 'a' }, BD: null }, lines: { MK: { pen: 'c', w: 2.8 } }, rights: ['BKM'] }).solo(), quiz: chooseVal('$BK$ の長さは、どれ？', M(k.s), [[M(fin(`${bd.s}-${mn.s}`).s), '左と右の、両方の出っぱりをたした長さだよ'], [M(mn.s), '$BK$ は、上の辺と下の辺の差から出そう']].filter((x) => x[0] !== M(k.s)) as [string, string][]) });
        g.set({ rights: [] });
        const mk2 = quick(b, g, { legs: ['BK', 'MK'], hyp: 'BM', v: { BK: k, BM: bm }, label: '台形の高さを求める', goal: '$△BKM$ で、台形の高さ $MK$ を求める', desc: '$△BKM$ は $∠K=90°$。斜辺は $BM$' });
        const S = calcG(b, `[1/2]×(${mn.s}+${bd.s})×${mk2.s}`, { label: '面積を求める', goal: '台形の面積を求める', first: '台形の面積は（上底＋下底）×高さ÷2', left: '\\S', unit: "'cm'^2", q: '切り口の面積は、どれ？', ng: [[`(${mn.s}+${bd.s})×${mk2.s}`, '最後に2でわるのを、わすれていないかな'], [`[1/2]×(${mn.s}+${bd.s})×${bm.s}`, '$BM$ はななめの辺。高さは $MK$ だよ']], fig: g.solo({ labs: { BD: bd.s, BK: null } }), why: why('なぜ、2でわるの？', '同じ台形をさかさにしてならべると、**平行四辺形**になる。台形は、その半分。', [{ lines: [ctr(`"底辺 "${mn.s}+${bd.s}`), ctr(`"高さ "${mk2.s}`)], note: '平行四辺形の底辺は、上底と下底をたした長さ' }]) });
        return done(S, `小さい三角形を切り取った図と見てもよい。切り口の辺をのばすと、$MN$ が $BD$ の半分なので、大きい三角形の4分の3になる。$[1/2]×${bd.s}×(${mk2.s}×2)×[3/4]=${fin(`[1/2]×${bd.s}×${mk2.s}×2×[3/4]`).s}$ で同じ！`);
      },
    };
  },
};
const rhomWhy = (p: number, q: number): Scene =>
  new Fig(planePane('r', { A: [-p, 0], M: [0, -q], G: [p, 0], N: [0, q] }, 'ひし形と、それをかこむ長方形', { body: [poly('rb', [[-p, -q], [p, -q], [p, q], [-p, q]], { pen: 'g', w: 1.8, dash: true })] }), { fills: [{ id: 'rc', p: 'A M G N', pen: 'e', fill: 0.26 }], lines: { AG: { pen: 'b', w: 2.4 }, MN: { pen: 'c', w: 2.4 } } }, { h: 176 }).solo();

/** 切り口の二等辺三角形 BDE の面積（E から BD に垂線 EM） */
function triArea(b: Builder, f: Fig, bd: Len, be: Len, eqi: boolean): { em: Len; S: Len } {
  const hm = halfOf(bd);
  const e0 = legOf(be, hm);
  const g = pull(b, f, {
    p: 'BDE', shape: '三角形', names: 'BDEM',
    flat: { B: [-N(hm), 0], D: [N(hm), 0], E: [0, N(e0)], M: [0, 0] },
    labs: { BE: { v: be.s, pen: 'b' }, BM: { v: hm.s, pen: 'a' } },
    label: '切り口を取り出す', goal: '面積を求めるために、高さを引く',
    desc: `$E$ から $BD$ に垂線 $EM$ を引く。$M$ は真ん中なので、$BM=${hm.s}$`,
    say: eqi ? '切り口は、正三角形 $BDE$' : '切り口は、$BE=DE$ の二等辺三角形 $BDE$',
    why: why('なぜ、M は BD の真ん中なの？', '二等辺三角形では、頂点から底辺に引いた垂線が、**底辺を2等分**する。', [{ lines: [ctr(`BE=DE=${be.s}`), ctr(`BM=[1/2]×${bd.s}=${hm.s}`)], note: '$EM$ は共通。斜辺と他の1辺が等しいので、2つの直角三角形は合同' }], '底辺を半分にするのを、わすれやすい。'),
  });
  g.set({ lines: { EM: { pen: 'c', w: 2.6 } } });
  const em = quick(b, g, { legs: ['BM', 'EM'], hyp: 'BE', v: { BM: hm, BE: be }, label: '切り口の高さを求める', goal: '$△EMB$ で、高さ $EM$ を求める', desc: '$△EMB$ は $∠M=90°$。斜辺は $BE$' });
  const S = calcG(b, `[1/2]×${bd.s}×${em.s}`, { label: '切り口の面積を求める', goal: '三角形の面積を求める', first: `底辺 $BD=${bd.s}$、高さ $EM=${em.s}$`, left: '\\S', unit: "'cm'^2", q: '切り口の面積は、どれ？', ng: [[`${bd.s}×${em.s}`, '三角形の面積だよ。半分にするのを、わすれていないかな'], [`[1/2]×${bd.s}×${be.s}`, '$BE$ は高さではないよ。$BD$ に垂直な $EM$ を使おう'], [`[1/2]×${hm.s}×${em.s}`, '底辺は、$BD$ ぜんぶの長さだよ']], fig: g.solo({ labs: { BM: null, BD: { v: bd.s, pen: 'a' } } }) });
  return { em, S };
}

/* ---- わり算で、長さを出す手 ---- */

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** un ＝ num÷den を、分数にする → 約分 → 分母の有理化 と、1手ずつ進める。last は、答えの出た図 */
function divide(b: Builder, un: string, num: Len, den: Len, x: Len, last: Scene, label: string): void {
  const whole = [num, den].every((l) => l.v.length === 1 && l.v[0].c.d === 1 && !/\./.test(l.s));
  const desc = `両辺を $${den.s}$ でわる`;
  const step = (m: string, o: { label: string; desc: string }): void => {
    b.step(eq(un, m), { ...o, ...(m === x.s || m.endsWith(`=${x.s}`) ? { fig: last } : {}) });
  };
  if (whole) {
    const rt = (c: number, n: number): string => (n === 1 ? String(c) : `${c === 1 ? '' : c}√{${n}}`);
    let [p, m, q, n] = [num.v[0].c.n, num.v[0].n, den.v[0].c.n, den.v[0].n];
    const g = gcd(p, q),
      k = gcd(m, n);
    step(`[${num.s}/${den.s}]`, { label, desc });
    [p, m, q, n] = [p / g, m / k, q / g, n / k];
    const fr = q === 1 && n === 1 ? rt(p, m) : `[${rt(p, m)}/${rt(q, n)}]`;
    if (g > 1 || k > 1) step(fr, { label: '約分する', desc: `分母と分子を $${rt(g, k)}$ でわる` });
    if (n > 1) {
      step(`[${rt(p, m)}×√{${n}}/${rt(q, n)}×√{${n}}]`, { label: '分母を有理化する', desc: `分母と分子に $√{${n}}$ をかけて、分母の √ をなくす` });
      const raw = `[${fin(`${rt(p, m)}×√{${n}}`).s}/${q * n}]`;
      step(raw === x.s ? raw : `${raw}=${x.s}`, { label: '計算する', desc: `$√{${n}}×√{${n}}=${n}$${raw === x.s ? '' : '。さいごに約分する'}` });
    }
    return;
  }
  /* わる数・わられる数が分数：わり算の式 → 逆数をかける → 約分・有理化を、1手ずつ */
  const part = (t: string): [string, string] => {
    const m = /^\[(.+)\/(.+)\]$/.exec(t);
    return m ? [m[1], m[2]] : [t, '1'];
  };
  const [n1, d1] = part(num.s),
    [n2, d2] = part(den.s);
  const flip = d2 === '1' ? `[1/${n2}]` : `[${d2}/${n2}]`;
  b.step(eq(un, `${num.s}÷${den.s}`), { label, desc });
  const r = new RootCalc(b, `${d1 === '1' ? n1 : `[${n1}/${d1}]`}×${flip}`, { fold: true, line: (m) => eq(un, m), fig: (now) => (plain(now) === plain(x.s) ? last : b.figure!) });
  b.step(r.line(), { label: '逆数をかける', desc: `$${den.s}$ でわるのは、$${flip}$ をかけるのと同じ` });
  r.run();
}
const vsub = (p: P3, q: P3): P3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const vdot = (p: P3, q: P3): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
/** 点 a から、平面 bcd に下ろした垂線の足（図の中の場所） */
function footOn(a: P3, b: P3, c: P3, d: P3): P3 {
  const [u, w] = [vsub(c, b), vsub(d, b)];
  const n: P3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const t = vdot(vsub(a, b), n) / vdot(n, n);
  return [a[0] - t * n[0], a[1] - t * n[1], a[2] - t * n[2]];
}

/* ---- 点と平面のきょり ---- */

const dst: Part1 = {
  kind: {
    k: 'dst',
    name: '点と平面のきょり',
    group: '切り口・球',
    sub: '体積を2通りに表す',
    form: '底面が1辺 {0} cm の正方形、高さ {1} cm の直方体で、\nA から、3点 B、D、E を通る平面までのきょりは？',
    f: [F1('底面の1辺'), F1('高さ')],
    ex: [vals('dst', [6, 6]), vals('dst', [4, 2]), vals('dst', [2, 4])],
    note: 'きょりは、$A$ から平面に垂直に下ろした線の長さ。立方体なら、同じ数を2つ入れる',
  },
  read(v): Job {
    const a = rLen(v, 0, '底面の1辺'),
      h = rLen(v, 1, '高さ');
    const cube = N(a) === N(h);
    const nm = cube ? '立方体' : '直方体';
    /* K は、A から平面 BDE に下ろした垂線の足。はじめは名前を書かず、方程式を立てる所で線を引く */
    const mk = (): Fig => boxFig(N(a), N(a), N(h), { names: 'ABCDEFGH', labs: { AB: a.s, AD: a.s, AE: h.s } }, (p) => ({ K: footOn(p.A, p.B, p.D, p.E) }), nm);
    const cut: Look = { fills: [{ id: 'cut', p: 'BDE', ...CUT }] };
    const size = cube ? `1辺が ${M(a.s)} cm の立方体` : `底面が1辺 ${M(a.s)} cm の正方形で、高さが ${M(h.s)} cm の直方体`;
    return {
      text: `${cube ? `1辺${T(a)}の立方体` : `${T(a)}・${T(a)}・${T(h)}の直方体`}で、Aと平面BDEのきょり`,
      ask: { text: `${size} $ABCDEFGH$ がある。頂点 $A$ と、3点 $B$、$D$、$E$ を通る平面とのきょりを求めよう。` },
      start: '点 $A$ と平面 $BDE$ のきょりを求める',
      pic: () => mk().solo(cut),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`AB=AD=${a.s}," "AE=${h.s}`), { label: '問題の図', goal: '点 $A$ と平面 $BDE$ のきょりを求める', desc: 'きょりは、三角錐 $ABDE$ で、#e{赤い $△BDE$} を底面にしたときの高さ', fig: f.solo(cut) });
        const half = fin(`[1/2]×${a.s}×${a.s}`);
        const V = calcG(b, `[1/3]×${half.s}×${h.s}`, {
          label: '三角錐の体積を求める', goal: '長さの分かる面を底面にして、体積を求める',
          first: `底面を $△ABD$ とする。面積は $[1/2]×${a.s}×${a.s}=${half.s}$、高さは $AE=${h.s}$`,
          left: '\\V', unit: "'cm'^3", q: '三角錐 $ABDE$ の体積は、どれ？',
          ng: [[`${half.s}×${h.s}`, '三角柱の体積になっているよ。錐なら、もう1つかけるものがある'], [`[1/3]×${a.s}×${a.s}×${h.s}`, '底面は正方形ではなく、その半分の三角形だよ']],
          fig: f.solo({ fills: [{ id: 'cut', p: 'BDE', pen: 'e', fill: 0.12 }, { id: 'tb', p: 'ABD', pen: 'a', fill: 0.36 }], lines: { AE: { pen: 'c', w: 3.4 } } }),
          why: whyTwoWays(),
        });
        const l: Look = { labs: { AD: null } };
        f.set(l);
        const bd = quick(b, f, { legs: ['AB', 'AD'], hyp: 'BD', v: { AB: a, AD: a }, label: '切り口の辺を求める', goal: '上の面の $△ABD$ で、$BD$ を求める', desc: '$△ABD$ は $∠A=90°$ の直角二等辺三角形', look: cut, why: faceWhy('上の面 $ABCD$', 'BD') });
        let be = bd;
        if (cube) b.add(ctr(`BD=DE=EB=${bd.s}`), { label: 'ほかの辺も調べる', goal: '切り口の、残りの2辺の長さを決める', desc: '$BE$ も $DE$ も、合同な正方形の対角線。切り口は正三角形', fresh: true, fig: f.solo({ ...cut, labs: { BE: { v: bd.s, pen: 'b' }, DE: { v: bd.s, pen: 'b' } } }), quiz: choose('切り口の $△BDE$ は、どんな三角形？', '正三角形', [['直角三角形', '3つの辺の長さを、1つずつ考えてみよう'], ['直角二等辺三角形', '$BE$ と $DE$ も、合同な正方形の対角線だよ']]) });
        else be = quick(b, f, { legs: ['AB', 'AE'], hyp: 'BE', v: { AB: a, AE: h }, label: '残りの辺を求める', goal: '手前の面の $△ABE$ で、$BE$ を求める', desc: '$△ABE$ は $∠A=90°$ の直角三角形。$DE$ も、同じ長さになる', look: cut });
        const { em, S } = triArea(b, f, bd, be, cube);
        const x = lenOf(rdiv(fin(`${V.s}×3`).v, S.v));
        const f2: Look = { fills: [{ id: 'cut', p: 'BDE', pen: 'e', fill: 0.32 }], labs: { BD: null, BE: null, AB: null, AD: null, AE: null, AK: { v: 'h', pen: 'c' } }, lines: { BD: null, BE: null, AK: { pen: 'c', w: 3.4 } }, rights: ['AKE'] };
        b.group({
          label: '体積から、きょりを求める', goal: '切り口を底面と見て、高さ $h$ の方程式を立てる',
          desc: `$h=${x.s}$ になる`,
          quiz: chooseVal('$h$ を求める式は、どれ？', M(`[1/3]×${S.s}×h=${V.s}`), [[M(`${S.s}×h=${V.s}`), '錐の体積だよ。もう1つ、かけるものがある'], [M(`[1/3]×${half.s}×h=${V.s}`), '今度は、切り口の $△BDE$ を底面にするよ'], [M(`[1/3]×${S.s}×${h.s}=${V.s}`), '$AE$ は、$△BDE$ に垂直ではないよ']]),
        });
        b.step(eq(`[1/3]×#e{${S.s}}×h`, V.s), { label: '体積をもう1通りで表す', desc: '#e{切り口 $△BDE$} を底面にすると、求めるきょり $h$ が高さになる', fig: f.solo(f2), fresh: true });
        const v3 = fin(`${V.s}×3`);
        b.step(eq(`#e{${S.s}}×h`, v3.s), { label: '両辺に 3 をかける', desc: `$${V.s}×3=${v3.s}$` });
        divide(b, 'h', v3, S, x, f.solo({ ...f2, labs: { ...f2.labs, AK: { v: x.s, pen: 'c', hot: true } } }), '面積でわる');
        return fits(b.done({ answer: cm(x.s), check: `$BD$ の真ん中を $M$ とすると、垂線は、直角三角形 $AEM$ の高さにもなる。面積の2倍を2通りで出すと、$AM×AE=${halfOf(bd).s}×${h.s}=${fin(`${halfOf(bd).s}×${h.s}`).s}$、$EM×h=${em.s}×${x.s}=${fin(`${em.s}×${x.s}`).s}$。同じになる！`, doneGoal: 'きょりが求まった！' }));
      },
    };
  },
};

/* ---- 頂点から対角線に下ろした垂線 ---- */

const perp: Part1 = {
  kind: {
    k: 'perp',
    name: '対角線への垂線',
    group: '切り口・球',
    sub: '面積を2通りに表す',
    form: 'たて {0} cm、よこ {1} cm、高さ {2} cm の直方体で、\n頂点 E から対角線 AG に下ろした垂線の長さは？',
    f: [F1('たて'), F1('よこ'), F1('高さ')],
    ex: [vals('perp', [3, 4, 12]), vals('perp', [6, 6, 6]), vals('perp', [3, 4, 5]), vals('perp', [2, 1, 2])],
    note: '上の面が $ABCD$、$A$ の真下が $E$ の直方体。立方体なら、3つとも同じ数を入れる',
  },
  read(v): Job {
    const [d, w, h] = ['たて', 'よこ', '高さ'].map((n, i) => rLen(v, i, n));
    const cube = N(d) === N(w) && N(w) === N(h);
    const nm = cube ? '立方体' : '直方体';
    const mk = (): Fig =>
      boxFig(N(w), N(d), N(h), { names: 'ABCDEFGHP', labs: { EF: w.s, FG: d.s, AE: h.s }, lines: { AG: { pen: 'b', w: 2.8 }, EP: { pen: 'e', w: 3 } }, rights: ['EPA'] }, (p): Record<string, P3> => {
        const u = vsub(p.G, p.A);
        const t = vdot(vsub(p.E, p.A), u) / vdot(u, u);
        return { P: [p.A[0] + t * u[0], p.A[1] + t * u[1], p.A[2] + t * u[2]] };
      }, nm);
    const size = cube ? `1辺が ${M(w.s)} cm の立方体` : `たて ${M(d.s)} cm、よこ ${M(w.s)} cm、高さ ${M(h.s)} cm の直方体`;
    return {
      text: `${cube ? `1辺${T(w)}の立方体` : `${T(d)}・${T(w)}・${T(h)}の直方体`}で、Eから対角線AGへの垂線`,
      ask: { text: `${size} $ABCDEFGH$ がある。頂点 $E$ から対角線 $AG$ に垂線 $EP$ を下ろす。$EP$ の長さを求めよう。` },
      start: '垂線 $EP$ の長さを求める',
      pic: () => mk().solo(),
      solve() {
        const b = steps(),
          f = mk();
        b.start(ctr(`EF=${w.s}," "FG=${d.s}," "AE=${h.s}`), { label: '問題の図', goal: '垂線 $EP$ の長さを求める', desc: '#e{赤い $EP$} は、#b{対角線 $AG$} に垂直な線', fig: f.solo() });
        const eg0 = hypOf(w, d);
        const tri = { fills: [{ id: 't', p: 'AEG', pen: 'd' as const, fill: 0.24, line: false }] };
        b.add(say('$EP$ は、$△AEG$ で $AG$ を底辺と見たときの**高さ**'), {
          label: '高さになる三角形を見つける',
          goal: '$EP$ を高さにもつ三角形をさがす',
          desc: '底辺と高さが分かれば、面積が出せる。面積から、逆に高さも出せる',
          fresh: true,
          fig: f.solo(tri),
          quiz: askHeight(),
          why: whyLean(N(eg0), N(h)),
        });
        f.set({ lines: { EP: null }, rights: [], names: 'ABCDEFGH' });
        const eg = quick(b, f, { legs: ['EF', 'FG'], hyp: 'EG', v: { EF: w, FG: d }, label: '底面の対角線を求める', goal: '底面の $△EFG$ で、$EG$ を求める', desc: '$△EFG$ は $∠F=90°$ の直角三角形' });
        f.set({ labs: { EF: null, FG: null } });
        const ag = quick(b, f, { legs: ['EG', 'AE'], hyp: 'AG', v: { EG: eg, AE: h }, label: `${nm}の対角線を求める`, goal: '$△AEG$ で、$AG$ を求める', desc: '$AE$ は底面に垂直なので、$∠E=90°$', why: whyPerp('AE', 'E', 'EG') });
        const [H, G] = [N(h), N(eg)];
        const m = Math.max(H, G);
        const [y, z] = [Math.max(H / m, 0.42), Math.max(G / m, 0.42)];
        const t = (y * y) / (y * y + z * z);
        const pane = planePane('q', { E: [0, 0], G: [z, 0], A: [0, y], P: [t * z, (1 - t) * y] }, '取り出した直角三角形 AEG と、E から AG に下ろした垂線 EP');
        const g = new Fig(pane, { names: 'AEG', fills: [{ id: 'cut', p: 'AEG', pen: 'd', fill: 0.18, line: false }], lines: { EG: { pen: 'a', w: 3 }, AE: { pen: 'c', w: 3 }, AG: { pen: 'b', w: 3 } }, labs: { EG: { v: eg.s, pen: 'a' }, AE: { v: h.s, pen: 'c' }, AG: { v: ag.s, pen: 'b' } }, rights: ['AEG'] });
        g.n = f.n;
        const byLeg = g.solo({ lines: { EG: { pen: 'a', w: 4, hot: true }, AE: { pen: 'c', w: 4, hot: true } } });
        const S = calcG(b, `[1/2]×${eg.s}×${h.s}`, {
          label: '三角形の面積を求める', goal: '直角をはさむ2辺から、$△AEG$ の面積を求める', first: `底辺 $EG=${eg.s}$、高さ $AE=${h.s}$ と見る`,
          left: '△AEG', unit: "'cm'^2", q: '$△AEG$ の面積は、どれ？', fig: byLeg,
          ng: [[`${eg.s}×${h.s}`, '三角形の面積だよ。半分にするのを、わすれていないかな'], [`[1/2]×${ag.s}×${h.s}`, '$AG$ と $AE$ は、垂直ではないよ。直角をはさむ2辺を使おう']],
        });
        g.set({ names: 'AEGP', rights: ['EPA'], lines: { EP: { pen: 'e', w: 3.2 } }, labs: { EG: null, AE: null, EP: { v: 'x', pen: 'e' } } });
        const x = lenOf(rdiv(fin(`${S.s}×2`).v, ag.v));
        b.group({ label: '面積から、垂線を求める', goal: '$AG$ を底辺と見て、高さ $x$ の方程式を立てる', desc: `$EP=${x.s}$ になる`, quiz: chooseVal('$EP=x$ を求める式は、どれ？', M(`[1/2]×${ag.s}×x=${S.s}`), [[M(`${ag.s}×x=${S.s}`), '三角形の面積だよ。もう1つ、かけるものがある'], [M(`[1/2]×${eg.s}×x=${S.s}`), '$EP$ が垂直なのは、どの辺かな。その辺が底辺だよ']]) });
        b.step(eq(`[1/2]×#b{${ag.s}}×#e{x}`, S.s), { label: '面積をもう1通りで表す', desc: '#b{$AG$} を底辺にすると、求める #e{$EP$} が高さになる', fresh: true, fig: g.solo(), why: whyTwoAreas(byLeg, g.solo({ lines: { AG: { pen: 'b', w: 4 }, EP: { pen: 'e', w: 4 } } })) });
        const s2 = fin(`${S.s}×2`);
        b.step(eq(`#b{${ag.s}}×#e{x}`, s2.s), { label: '両辺に 2 をかける', desc: `$${S.s}×2=${s2.s}$` });
        divide(b, 'x', s2, ag, x, g.solo({ labs: { EP: { v: x.s, pen: 'e', hot: true } } }), '底辺でわる');
        const [p, q] = [legOf(h, x), legOf(eg, x)];
        return fits(b.done({ answer: cm(x.s), check: `$AP$ と $PG$ を求めて、たしてみる。$AP=√{AE^2-EP^2}=${p.s}$、$PG=√{EG^2-EP^2}=${q.s}$。たすと $${fin(`${p.s}+${q.s}`).s}$ で、$AG$ と同じ！`, doneGoal: '垂線の長さが求まった！' }));
      },
    };
  },
};
const askHeight = (): Quiz[] =>
  choose('$EP$ を高さにもつ三角形は、どれ？', '$△AEG$（底辺は $AG$）', [
    ['$△AEF$（底辺は $AF$）', '$EP$ は $AF$ にとどいていないよ。$P$ は、どの線の上にあるかな'],
    ['$△EFG$（底辺は $EG$）', '$E$ は底辺のはしだよ。$EP$ が垂直になっている線は、どれかな'],
  ]);
/** 高さは、たてに立った線とはかぎらないわけ：三角形をまわして、AG を下に置く */
const whyLean = (eg: number, h: number): Why => {
  const m = Math.max(eg, h);
  const [z, y] = [Math.max(eg / m, 0.42), Math.max(h / m, 0.42)];
  const t = (y * y) / (y * y + z * z);
  const all = Math.atan2(y, z);
  const pic = (k: number): Scene => {
    const [c, s] = [Math.cos(all * k), Math.sin(all * k)];
    const R = (p: P2): P2 => [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
    const p = { E: R([0, 0]), G: R([z, 0]), A: R([0, y]), P: R([t * z, (1 - t) * y]) };
    return new Fig(planePane('w', p, k === 1 ? 'AG が水平になるまでまわした三角形 AEG。EP が、まっすぐ立っている' : '三角形 AEG をまわしているところ'), { names: 'AEGP', fills: [{ id: 'wt', p: 'AEG', pen: 'd', fill: 0.18, line: false }], lines: { EG: { pen: 'a', w: 2.6 }, AE: { pen: 'c', w: 2.6 }, AG: { pen: 'b', w: 3.4 }, EP: { pen: 'e', w: 3.4 } }, rights: ['EPA'] }, { h: 170, mar: [42, 24, 42, 24] }).solo();
  };
  return why('ななめの線でも、「高さ」なの？', '三角形の高さは、**底辺に垂直な線**。底辺がななめなら、高さもななめになる。', [
    { play: [pic(0), pic(0.5), pic(1)], note: '三角形をまわすと、$AG$ が水平になる。このとき、$EP$ は $AG$ に垂直に立っている', ms: 900 },
  ]);
};
const whyTwoAreas = (one: Scene, two: Scene): Why =>
  why('なぜ、面積を2通りに表すの？', '同じ三角形の面積は、**どの辺を底辺にしても同じ**。$AG$ を底辺にすると、求めたい垂線が「高さ」になる。', [
    { play: [one, two], note: '1枚目：直角をはさむ2辺で、面積が出る。2枚目：$AG$ を底辺にすると、垂線が高さになる', ms: 1000 },
    { lines: [ctr('[1/2]×#a{EG}×#c{AE}=[1/2]×#b{AG}×#e{EP}')], note: '左は計算できる。分からないのは $EP$ だけ' },
  ], '直角三角形の斜辺に下ろした垂線は、この方法で求められる。');

export const SECS: Part1[] = [sec, dst, perp];
