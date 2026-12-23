/* 問題文（ask）と、タイトル（text）。図の数字を読めない人にも、文だけで問題が分かるように、長さはぜんぶ文に書く。 */
import type { Ask } from '../../kit/theme.ts';
import { dbl, Fm, qeq, type P, type Qt, type Rat, type Want } from './base.ts';
import { projName } from './sback.ts';
import { combName, REV } from './scomp.ts';
import { areaName } from './scone.ts';
import { pieName } from './spie.ts';

const W: Record<Want, string> = { v: '体積', s: '表面積', l: '側面積' };

/* ---- 問題文 ---- */

export function askOf(p: P): Ask {
  const f = new Fm(p.dec);
  return { text: sentence(p, f) };
}
function sentence(p: P, f: Fm): string {
  const t = f.t;
  switch (p.k) {
    case 'box':
      if (qeq(p.a, p.b) && qeq(p.b, p.h)) return `1辺 ${t(p.a)} の立方体がある。\nこの立方体の${W[p.w]}を求めよう。`;
      if (qeq(p.a, p.b)) return `底面が1辺 ${t(p.a)} の正方形で、高さが ${t(p.h)} の正四角柱がある。\nこの立体の${W[p.w]}を求めよう。`;
      return `横 ${t(p.a)}、おく行き ${t(p.b)}、高さ ${t(p.h)} の直方体がある。\nこの直方体の${W[p.w]}を求めよう。`;
    case 'tri': {
      const right = (p.p && qeq(p.p, p.h)) || (p.q && qeq(p.q, p.h));
      const base =
        p.p && p.q
          ? right
            ? `底面が、3辺 ${t(p.a)}・${t(p.p)}・${t(p.q)} の直角三角形`
            : `底面が、3辺 ${t(p.a)}・${t(p.p)}・${t(p.q)} の三角形`
          : `底面が、底辺 ${t(p.a)}、高さ ${t(p.h)} の三角形`;
      return `${base}で、柱の高さが ${t(p.H)} の三角柱がある。${p.p && p.q && !right ? `底面の三角形は、底辺を ${t(p.a)} とすると、高さが ${t(p.h)} になる。` : ''}\nこの三角柱の${W[p.w]}を求めよう。`;
    }
    case 'trap':
      return `底面が、上底 ${t(p.c)}、下底 ${t(p.a)}、高さ ${t(p.h)} の台形で、柱の高さが ${t(p.H)} の四角柱がある。${p.p && p.q ? (qeq(p.p, p.q) ? `台形のほかの2辺は、どちらも ${t(p.p)}。` : `台形のほかの2辺は ${t(p.p)} と ${t(p.q)}。`) : ''}\nこの四角柱の${W[p.w]}を求めよう。`;
    case 'quad':
      return p.s === 'rhom' ? `底面が、対角線 ${t(p.a)} と ${t(p.h)} のひし形で、高さが ${t(p.H)} の四角柱がある。\nこの四角柱の体積を求めよう。` : `底面が、底辺 ${t(p.a)}、高さ ${t(p.h)} の平行四辺形で、柱の高さが ${t(p.H)} の四角柱がある。\nこの四角柱の体積を求めよう。`;
    case 'ell':
      return `横 ${t(p.W)}、たて ${t(p.T)} の長方形から、横 ${t(p.a)}、たて ${t(p.h)} の長方形が欠けた形を底面とする、高さ ${t(p.H)} の柱がある。\nこの立体の${W[p.w]}を求めよう。`;
    case 'stair':
      return `同じ大きさの段が ${p.n} だんある、階段の形の立体がある。横は全体で ${t(p.W)}、たては全体で ${t(p.T)}、はばは ${t(p.H)}。\nこの立体の${W[p.w]}を求めよう。`;
    case 'cyl':
      return `底面の${p.d ? `直径が ${t(dbl(p.r))}` : `半径が ${t(p.r)}`}、高さが ${t(p.h)} の円柱がある。\nこの円柱の${W[p.w]}を求めよう。`;
    case 'pie':
      return `底面が、半径 ${t(p.r)}${pieName(p.g) === '半円の柱' ? ' の半円' : `、中心角 $${f.n(p.g)}°$ のおうぎ形`}で、高さが ${t(p.h)} の柱がある。\nこの立体の${W[p.w]}を求めよう。`;
    case 'area':
      return `底面積が ${f.tu(p.S, 'cm2')}、高さが ${t(p.h)} の${areaName(p)}がある。\nこの立体の体積を求めよう。`;
    case 'pyr':
      return `底面が1辺 ${t(p.a)} の正方形で、${list([p.h ? `高さが ${t(p.h)}` : '', p.l ? `側面の三角形の高さが ${t(p.l)}` : ''])} の正四角錐がある。\nこの正四角錐の${W[p.w]}を求めよう。`;
    case 'tpyr':
      return p.w === 'v' ? `底面が、底辺 ${t(p.a)}、高さ ${t(p.h)} の三角形で、立体の高さが ${t(p.H!)} の三角錐がある。\nこの三角錐の体積を求めよう。` : `底面が1辺 ${t(p.a)} の正三角形（高さは約 ${t(p.h)}）で、側面の三角形の高さが、どれも ${t(p.l!)} の三角錐がある。\nこの三角錐の${W[p.w]}を求めよう。`;
    case 'cone':
      return `底面の${p.d ? `直径が ${t(dbl(p.r))}` : `半径が ${t(p.r)}`}、${list([p.h ? `高さが ${t(p.h)}` : '', p.l ? `母線の長さが ${t(p.l)}` : ''])} の円錐がある。\nこの円錐の${W[p.w]}を求めよう。`;
    case 'fan':
      return `底面の半径が ${t(p.r)}、母線の長さが ${t(p.l)} の円錐がある。\n${p.w === 'ang' ? '展開図にしたときの、側面のおうぎ形の中心角を求めよう。' : `側面のおうぎ形の中心角を使って、円錐の${p.w === 'l' ? '側面積' : '表面積'}を求めよう。`}`;
    case 'fan2':
      return `側面の展開図が、半径 ${t(p.l)}、中心角 $${f.n(p.g)}°$ のおうぎ形になる円錐がある。\nこの円錐の${p.w === 'r' ? '底面の円の半径' : p.w === 'l' ? '側面積' : '表面積'}を求めよう。`;
    case 'ball':
      return `${p.d ? `直径 ${t(dbl(p.r))}` : `半径 ${t(p.r)}`} の${p.half ? '半球' : '球'}がある。\nこの${p.half ? '半球' : '球'}の${W[p.w]}を求めよう。`;
    case 'fit':
      return `半径 ${t(p.r)} の球が、円柱の中にちょうど入っている。\n${p.w === 'v' ? '球の体積は、円柱の体積の何倍かを求めよう。' : p.w === 's' ? '球の表面積と、円柱の側面積を求めて、くらべよう。' : '円柱と球のあいだの、すきまの体積を求めよう。'}`;
    case 'ratio': {
      const n = (s: 'cyl' | 'cone'): string => (s === 'cyl' ? '円柱' : '円錐');
      return `${n(p.s1)}アは、底面の半径 ${t(p.r1)}、高さ ${t(p.h1)}。${n(p.s2)}イは、底面の半径 ${t(p.r2)}、高さ ${t(p.h2)}。\nイの体積は、アの体積の何倍かを求めよう。`;
    }
    case 'proj': {
      const top = p.t === 'circ' ? `直径 ${t(p.w)} の円` : p.t === 'quad' ? (qeq(p.w, p.d) ? `1辺 ${t(p.w)} の正方形` : `横 ${t(p.w)}、たて ${t(p.d)} の長方形`) : `底辺 ${t(p.w)}、高さ ${t(p.d)} の三角形`;
      return `立面図が、横 ${t(p.w)}、高さ ${t(p.h)} の${p.f === 'rect' ? '長方形' : '二等辺三角形'}、平面図が、${top}になる立体がある。\nこの立体の体積を求めよう。`;
    }
    case 'rev': {
      const i = REV[p.s];
      const ls = i.f.map((n, j) => (p.x[j] ? `${n} ${t(p.x[j]!)}` : '')).filter(Boolean);
      return `図のような${i.flat.replace(/（.*）/, '')}（${ls.join('、')}）を、直線 $ℓ$ のまわりに1回転させる。\nできる立体の${W[p.w]}を求めよう。`;
    }
    case 'house':
      return `底面が1辺 ${t(p.a)} の正方形で、高さが ${t(p.h)} の正四角柱の上に、底面がぴったり重なる正四角錐をのせた立体がある。正四角錐は、${list([p.t ? `高さが ${t(p.t)}` : '', p.l ? `側面の三角形の高さが ${t(p.l)}` : ''])}。\nこの立体の${W[p.w]}を求めよう。`;
    case 'comb':
      return `${combText(p, f)}\nこの立体の${W[p.w]}を求めよう。`;
    case 'frus':
      return `底面の半径 ${t(p.R)}、高さ ${t(p.H)}${p.L ? `、母線 ${t(p.L)}` : ''} の円錐を、底面と平行な平面で切り、上にできた、半径 ${t(p.r)}、高さ ${t(p.h)}${p.l ? `、母線 ${t(p.l)}` : ''} の小さい円錐を取りのぞく。\n残った立体の${W[p.w]}を求めよう。`;
    case 'cut': {
      const cube = qeq(p.a, p.b) && qeq(p.b, p.h),
        full = qeq(p.x, p.a) && qeq(p.y, p.b) && qeq(p.z, p.h);
      const body = cube ? `1辺 ${t(p.a)} の立方体` : `横 ${t(p.a)}、おく行き ${t(p.b)}、高さ ${t(p.h)} の直方体`;
      return `${body}を、${full ? '図のような3つの頂点を通る平面で切る' : `1つの角から、横に ${t(p.x)}、おくに ${t(p.y)}、たてに ${t(p.z)} はなれた3つの点を通る平面で切る`}。\n${p.w === 'cut' ? '切り取られる三角錐の体積を求めよう。' : '三角錐を切り取った、残りの立体の体積を求めよう。'}`;
    }
    case 'wedge': {
      const full = qeq(p.p, p.H) && qeq(p.q, p.H);
      return `底面が $∠B=90°$ の直角三角形 $ABC$ で、高さが ${t(p.H)} の三角柱がある。$AB$ は ${t(p.a)}、$BC$ は ${t(p.b)} とする。${full ? '頂点 $A$ と、上の面の頂点 $E$・$F$ を通る平面で切る。' : `$B$ の真上 ${t(p.p)} の点を $P$ とし、$C$ の真上 ${t(p.q)} の点を $Q$ として、$A$・$P$・$Q$ を通る平面で切る。`}\n切り分けた${p.w === 'cut' ? '下の四角錐' : '上の立体'}の体積を求めよう。`;
    }
    case 'slant':
      return `底面の半径が ${t(p.r)} の円柱を、ななめに切った立体がある。高さは、いちばん低い所が ${t(p.a)}、いちばん高い所が ${t(p.b)}。\nこの立体の体積を求めよう。`;
    case 'fold':
      return `1辺 ${t(p.a)} の正方形 $ABCD$ の紙がある。辺 $BC$・$CD$ のまん中の点を $E$・$F$ として、$AE$・$EF$・$AF$ で折ると、三角錐ができる。\n${p.w === 'v' ? 'この三角錐の体積を求めよう。' : p.w === 's' ? 'この三角錐の表面積を求めよう。' : '三角形 $AEF$ を底面としたときの、三角錐の高さを求めよう。'}`;
    case 'octa':
      return `1辺 ${t(p.a)} の立方体の、6つの面のまん中の点を結ぶと、正八面体ができる。\nこの正八面体の体積を求めよう。`;
    case 'back': {
      const body = p.s === 'cyl' ? '円柱' : '円錐',
        w = p.g === 'v' ? '体積' : p.g === 'l' ? '側面積' : '表面積';
      return `底面の半径が ${t(p.r)}、${w}が ${f.tu(p.G, p.g === 'v' ? 'cm3' : 'cm2')} の${body}がある。\nこの${body}の${p.s === 'cone' && p.g !== 'v' ? '母線の長さ' : '高さ'}を求めよう。`;
    }
    case 'backr': {
      const [body, w] = BACKR[p.s];
      const h = p.h ? `${p.s === 'conel' ? '母線の長さ' : '高さ'}が ${t(p.h)}、` : '';
      return `${h}${w}が ${f.tu(p.G, w === '体積' ? 'cm3' : 'cm2')} の${body}がある。\n${body === '球' ? 'この球の半径' : `この${body}の、底面の円の半径`}を求めよう。`;
    }
    case 'backp': {
      const body = p.g === 'S' ? (p.s === 'pri' ? '五角柱' : '五角錐') : p.s === 'pri' ? '正四角柱' : '正四角錐';
      return `${p.g === 'S' ? `底面積が ${f.tu(p.a, 'cm2')}` : `底面が1辺 ${t(p.a)} の正方形`}、体積が ${f.tu(p.V, 'cm3')} の${body}がある。\nこの立体の高さを求めよう。`;
    }
    case 'water':
      return `${p.s === 'box' ? `底面が、横 ${t(p.a)}、おく行き ${t(p.b!)} の直方体の容器` : `底面の半径が ${t(p.a)} の円柱の容器`}に、水が ${f.tu(p.V, 'cm3')} 入っている。\n水の深さを求めよう。`;
    case 'tilt':
      return `横 ${t(p.a)}、おく行き ${t(p.b)}、高さ ${t(p.h)} の直方体の容器に、水がいっぱいに入っている。${p.s === 'wedge' ? '水面が底の辺に着くまで、容器をかたむけた。' : p.s === 'trap' ? `水面が、底から ${t(p.x!)} の高さになるまで、容器をかたむけた。` : '水面が3つの頂点を通るまで、容器をかたむけた。'}\n${p.w === 'v' ? '残った水の体積を求めよう。' : '容器をもとにもどしたときの、水の深さを求めよう。'}`;
    case 'pour': {
      const a = p.f === 'half' ? `半径 ${t(p.r)} の半球` : `底面の半径 ${t(p.r)}、深さ ${t(p.h!)} の${p.f === 'cone' ? '円錐' : '円柱'}`;
      return `${a}の形の容器に、水がいっぱいに入っている。この水を、${p.t === 'cyl' ? `底面の半径 ${t(p.R)} の円柱` : `底面が1辺 ${t(p.R)} の正四角柱`}の容器に、ぜんぶうつす。\nうつした水の深さを求めよう。`;
    }
    case 'sink':
      return `底面の半径が ${t(p.R)} の円柱の容器に、水が入っている。ここに、半径 ${t(p.r)} の鉄の球を${p.n > 1 ? ` ${p.n} 個` : ''}しずめる（水はあふれない）。\n水面は、何 cm 上がるかを求めよう。`;
    case 'fill':
      return `底面の半径が ${t(p.R)} の円柱の容器に、半径 ${t(p.r)} の鉄の球が1つ入っている。ここに水を ${f.tu(p.V, 'cm3')} 入れると、球は水にかくれた。\n底から水面までの高さを求めよう。`;
    case 'roll':
      if (p.s === 'cup') return `口の円の半径が ${t(p.r)}、底の円の半径が ${t(p.r2!)}、側面のななめの長さが ${t(p.l)} の紙コップを、台の上で転がす。\nはじめの場所にもどるまでに、何回転するかを求めよう。`;
      return p.w === 'l' ? `底面の半径が ${t(p.r)} の円錐を、頂点を中心にして台の上で転がすと、ちょうど $${f.n(p.l)}$ 回転して、はじめの場所にもどった。\nこの円錐の母線の長さを求めよう。` : `底面の半径が ${t(p.r)}、母線の長さが ${t(p.l)} の円錐を、頂点を中心にして台の上で転がす。\nはじめの場所にもどるまでに、何回転するかを求めよう。`;
    default:
      return `母線の長さが等しい、2つの円錐がある。底面の半径は ${t(p.r1)} と ${t(p.r2)}。側面の展開図を合わせると、ちょうど1つの円になる。\n${p.w === 'l' ? '母線の長さを求めよう。' : `底面の半径が ${t(p.r1)} の円錐の、側面の中心角を求めよう。`}`;
  }
}
const list = (a: readonly string[]): string => a.filter(Boolean).join('、');
export const BACKR: Record<'cyl' | 'cone' | 'ball' | 'balls' | 'cyll' | 'conel', [string, '体積' | '側面積' | '表面積']> = {
  cyl: ['円柱', '体積'],
  cone: ['円錐', '体積'],
  ball: ['球', '体積'],
  balls: ['球', '表面積'],
  cyll: ['円柱', '側面積'],
  conel: ['円錐', '側面積'],
};
function combText(p: Extract<P, { k: 'comb' }>, f: Fm): string {
  const [a, b, c, d, e] = p.x,
    t = (v: Rat | null): string => (v ? f.t(v) : '');
  switch (p.s) {
    case 'tower':
      return `底面の半径 ${t(a)}、高さ ${t(b)} の円柱の上に、底面が同じ大きさで、${list([c ? `高さ ${t(c)}` : '', d ? `母線 ${t(d)}` : ''])} の円錐をのせた立体がある。`;
    case 'bore':
      return `底面の半径 ${t(a)}、高さ ${t(b)} の円柱から、底面が同じ大きさで、${list([c ? `高さ ${t(c)}` : '', d ? `母線 ${t(d)}` : ''])} の円錐をくりぬいた立体がある。`;
    case 'pipe':
      return `底面の半径 ${t(a)}、高さ ${t(c)} の円柱のまん中に、半径 ${t(b)} の円柱の形の穴があいている。`;
    case 'drop':
      return `半径 ${t(a)} の半球の上に、底面が同じ大きさで、${list([b ? `高さ ${t(b)}` : '', c ? `母線 ${t(c)}` : ''])} の円錐をのせた立体がある。`;
    case 'dome':
      return `底面の半径 ${t(a)}、高さ ${t(b)} の円柱の上に、同じ半径の半球をのせた立体がある。`;
    case 'scoop':
      return `底面の半径 ${t(a)}、高さ ${t(b)} の円柱から、同じ半径の半球をくりぬいた立体がある。`;
    default:
      return `底面の半径が ${t(a)} の2つの円錐を、底面でくっつけた立体がある。上の円錐は ${list([b ? `高さ ${t(b)}` : '', d ? `母線 ${t(d)}` : ''])}、下の円錐は ${list([c ? `高さ ${t(c)}` : '', e ? `母線 ${t(e)}` : ''])}。`;
  }
}

/* ---- タイトル ---- */

export function titleOf(p: P): string {
  const f = new Fm(p.dec),
    c = (v: Rat | null): string => (v ? `${f.p(v)}cm` : ''),
    q = (v: Qt, u: string): string => `${f.pq(v)}${u}`;
  switch (p.k) {
    case 'box':
      return qeq(p.a, p.b) && qeq(p.b, p.h) ? `1辺${c(p.a)}の立方体の${W[p.w]}` : `直方体（${f.p(p.a)}×${f.p(p.b)}×${f.p(p.h)}）の${W[p.w]}`;
    case 'tri':
      return `三角柱（底辺${c(p.a)}・高さ${c(p.h)}・柱${c(p.H)}）の${W[p.w]}`;
    case 'trap':
      return `底面が台形の柱（柱の高さ${c(p.H)}）の${W[p.w]}`;
    case 'quad':
      return `底面が${p.s === 'rhom' ? 'ひし形' : '平行四辺形'}の柱（柱の高さ${c(p.H)}）の体積`;
    case 'ell':
      return `L字の形の柱（柱の高さ${c(p.H)}）の${W[p.w]}`;
    case 'stair':
      return `${p.n}だんの階段の形の${W[p.w]}`;
    case 'cyl':
      return `円柱（${p.d ? `直径${c(dbl(p.r))}` : `半径${c(p.r)}`}・高さ${c(p.h)}）の${W[p.w]}`;
    case 'pie':
      return `${pieName(p.g)}（半径${c(p.r)}${pieName(p.g) === '半円の柱' ? '' : `・中心角${f.p(p.g)}°`}・高さ${c(p.h)}）の${W[p.w]}`;
    case 'area':
      return `底面積${f.pq(p.S)}cm²・高さ${c(p.h)}の${areaName(p)}の体積`;
    case 'pyr':
      return `正四角錐（底面の1辺${c(p.a)}・${p.w === 'v' ? `高さ${c(p.h)}` : `側面の高さ${c(p.l)}`}）の${W[p.w]}`;
    case 'tpyr':
      return `三角錐（底辺${c(p.a)}・${p.w === 'v' ? `高さ${c(p.H)}` : `側面の高さ${c(p.l)}`}）の${W[p.w]}`;
    case 'cone':
      return `円錐（${p.d ? `直径${c(dbl(p.r))}` : `半径${c(p.r)}`}・${p.w === 'v' ? `高さ${c(p.h)}` : `母線${c(p.l)}`}）の${W[p.w]}`;
    case 'fan':
      return `円錐（半径${c(p.r)}・母線${c(p.l)}）の${p.w === 'ang' ? '側面の中心角' : `${p.w === 'l' ? '側面積' : '表面積'}（中心角を使う）`}`;
    case 'fan2':
      return `側面が半径${c(p.l)}・${f.p(p.g)}°の円錐の${p.w === 'r' ? '底面の半径' : p.w === 'l' ? '側面積' : '表面積'}`;
    case 'ball':
      return `${p.d ? `直径${c(dbl(p.r))}` : `半径${c(p.r)}`}の${p.half ? '半球' : '球'}の${W[p.w]}`;
    case 'fit':
      return `半径${c(p.r)}の球が入る円柱の${p.w === 'v' ? '体積の比べ方' : p.w === 's' ? '側面積の比べ方' : 'すきまの体積'}`;
    case 'ratio':
      return `2つの立体（半径${c(p.r1)}と${c(p.r2)}）の体積は何倍か`;
    case 'proj':
      return `投影図の${projName(p.f, p.t, qeq(p.w, p.d))}の体積`;
    case 'rev': {
      const s = REV[p.s].flat.replace(/（.*）/, '');
      return `${s}を1回転させた立体の${W[p.w]}`;
    }
    case 'house':
      return `正四角柱に正四角錐をのせた立体（1辺${c(p.a)}）の${W[p.w]}`;
    case 'comb':
      return `${combName(p.s)}（半径${c(p.x[0])}）の${W[p.w]}`;
    case 'frus':
      return `円錐（半径${c(p.R)}）の上を切り取った立体の${W[p.w]}`;
    case 'cut':
      return `${qeq(p.a, p.b) && qeq(p.b, p.h) ? `1辺${c(p.a)}の立方体` : '直方体'}を切った${p.w === 'cut' ? '三角錐' : '残り'}の体積`;
    case 'wedge':
      return `三角柱を平面で切った${p.w === 'cut' ? '四角錐' : '上の立体'}の体積`;
    case 'slant':
      return `ななめに切った円柱（半径${c(p.r)}）の体積`;
    case 'fold':
      return `1辺${c(p.a)}の紙を折った三角錐の${p.w === 'v' ? '体積' : p.w === 's' ? '表面積' : '高さ'}`;
    case 'octa':
      return `1辺${c(p.a)}の立方体にできる正八面体の体積`;
    case 'back':
      return `${p.g === 'v' ? '体積' : p.g === 'l' ? '側面積' : '表面積'}${q(p.G, p.g === 'v' ? 'cm³' : 'cm²')}の${p.s === 'cyl' ? '円柱' : '円錐'}の${p.s === 'cone' && p.g !== 'v' ? '母線' : '高さ'}`;
    case 'backr':
      return `${BACKR[p.s][1]}${q(p.G, BACKR[p.s][1] === '体積' ? 'cm³' : 'cm²')}の${BACKR[p.s][0]}の半径`;
    case 'backp':
      return `体積${f.p(p.V)}cm³の${p.g === 'S' ? (p.s === 'pri' ? '五角柱' : '五角錐') : p.s === 'pri' ? '正四角柱' : '正四角錐'}の高さ`;
    case 'water':
      return `${p.s === 'box' ? '直方体' : '円柱'}の容器に入れた水（${q(p.V, 'cm³')}）の深さ`;
    case 'tilt':
      return `かたむけた直方体の容器の水の${p.w === 'v' ? '体積' : '深さ'}`;
    case 'pour':
      return `${p.f === 'cone' ? '円錐' : p.f === 'cyl' ? '円柱' : '半球'}の容器の水をうつした深さ`;
    case 'sink':
      return `半径${c(p.r)}の球をしずめて上がる水面`;
    case 'fill':
      return `半径${c(p.r)}の球が入った容器の水面の高さ`;
    case 'roll':
      return p.s === 'cup' ? '転がした紙コップの回転の数' : p.w === 'l' ? `${f.p(p.l)}回転でもどる円錐の母線` : `転がした円錐（半径${c(p.r)}・母線${c(p.l)}）の回転の数`;
    default:
      return `側面を合わせて円になる2つの円錐の${p.w === 'l' ? '母線' : '中心角'}`;
  }
}
