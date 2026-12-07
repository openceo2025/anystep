/* 「なぜ？」：その1手だけを説明するための材料を作る。DOM には依存しない。 */
import type { Rat } from '../../core/rational.ts';
import { clone, nid, type Equation, type NumTerm, type QuotTerm, type Term, type TimesTerm, type XTerm } from './model.ts';
import { MINUS, pq, psum, ptxt, stxt } from './render.ts';
import type { Solution, Why } from './steps.ts';

export type WhyBlock = { eq: Equation; note?: string } | { expr: Term[]; note?: string } | { html: string };
export interface WhyNumline {
  v: Rat;
  s: number;
  unit: string;
}
export interface WhyView {
  title: string;
  rule: string;
  blocks: WhyBlock[];
  warn: string;
  numline?: WhyNumline;
  legend?: boolean;
}

/** その手の「前の行」（動きの途中はとばす） */
export function beforeIdx(sol: Solution, si: number): number {
  if (si < 1) return 0;
  let j = si - 1;
  while (j > 0 && sol.S[j].mid) j--;
  return j;
}
const fracHTML = (n: string, d: string): string => `<span class="fr"><span class="fn">${n}</span><span class="fd">${d}</span></span>`;
const rawEq = (l: string, r: string): string =>
  `<div class="eq"><div class="side" data-side="L">${l}</div><span class="es">=</span><div class="side" data-side="R">${r}</div></div>`;

export function buildWhy(sol: Solution, si: number): WhyView {
  const st = sol.S[si],
    w: Why = st.w || { kind: 'none' };
  const before = clone(sol.S[beforeIdx(sol, si)].eq),
    after = clone(st.eq);
  const W: WhyView = { title: st.label, rule: '', blocks: [], warn: '' };
  const kids = (items: Term[]): string => items.map((t) => stxt(t)).join(' と ');
  switch (w.kind) {
    case 'start':
      W.title = '「項」ってなに？';
      W.rule = '式は「項」のあつまり。＋や − の符号は、うしろの数といっしょに 1つの項 になる。';
      W.blocks.push({ eq: after, note: '左辺の項：' + kids(after.L) + '　／　右辺の項：' + kids(after.R) });
      W.blocks.push({
        html: '<p class="desc">たとえば「5x − 8」は「5x から 8 をひく」ではなく、<b>＋5x</b> と <b>−8</b> の2つの項がならんでいる、と見る。項を動かすときは、符号もいっしょに動く。</p>',
      });
      W.legend = true;
      break;
    case 'swap':
      W.title = '左右を入れかえてもいいの？';
      W.rule = '等式の性質：A ＝ B ならば B ＝ A';
      W.blocks.push({ eq: before }, { eq: after, note: 'x のある辺を左にすると、あとの計算が見やすい' });
      break;
    case 'mult': {
      const M = w.M,
        wrap = (t: Term): TimesTerm => ({ id: nid(), k: 'm', s: t.s, M, t: clone(t) });
      W.title = `なぜ両辺に ${M} をかけていいの？`;
      W.rule = '等式の性質：A ＝ B ならば A × C ＝ B × C';
      W.blocks.push({ eq: before, note: w.dec && w.frac ? '小数と分数がまじっている' : w.dec ? '小数がある' : '分数がある' });
      W.blocks.push({ eq: { L: before.L.map(wrap), R: before.R.map(wrap) }, note: `両辺のすべての項に ${M} をかける` });
      W.blocks.push({ eq: after, note: '約分すると、整数だけの式になった' });
      W.warn = `かけるのは「すべての項」。${M} をかけわすれる項があると、等式がこわれる！`;
      break;
    }
    case 'dist':
      W.title = 'かっこのはずし方';
      W.rule = '分配法則：a(b ＋ c) ＝ a×b ＋ a×c　かっこの前の数を、中のすべての項にかける';
      W.blocks.push({ expr: [w.p], note: 'このかっこをはずす' });
      W.blocks.push({ expr: [Object.assign(clone(w.p), { showX: true })], note: `かっこの前の ${w.cs} とかっこの間には、× が省略されている` });
      W.blocks.push({ expr: w.mps, note: `${w.cs}× を、かっこの中の すべての項 にかける` });
      W.blocks.push({ expr: w.out, note: 'かけ算をすると、かっこがなくなる' });
      if (w.p.s < 0) W.warn = 'かっこの前が − のときは、中のすべての項の符号が反転する。うしろの項の符号を変えわすれやすい！';
      break;
    case 'move': {
      const all = [...before.L, ...before.R],
        t = all.find((u) => u.id === w.id) as NumTerm | XTerm;
      const ng = Object.assign(clone(t), { s: -t.s });
      W.title = `なぜ ${stxt(t)} の符号が変わるの？`;
      W.rule = '等式の性質：両辺に同じ数をたしても、等式は成り立つ';
      const add = (): Term => Object.assign(clone(ng), { id: nid(), hl: true });
      W.blocks.push({ eq: before, note: `${stxt(t)} を ${w.from === 'L' ? '左辺' : '右辺'}から消したい` });
      W.blocks.push({ eq: { L: [...before.L, add()], R: [...before.R, add()] }, note: `両辺に ${stxt(ng)} をたす` });
      const mark = (items: Term[]): Term[] => items.map((u) => (u.id === t.id ? Object.assign(clone(u), { cx: true }) : u));
      const cxAdd: Term = Object.assign(clone(ng), { id: nid(), cx: true }),
        plain: Term = Object.assign(clone(ng), { id: nid() });
      W.blocks.push({
        eq: w.from === 'L' ? { L: [...mark(before.L), cxAdd], R: [...before.R, plain] } : { L: [...before.L, plain], R: [...mark(before.R), cxAdd] },
        note: `${stxt(t)} と ${stxt(ng)} で 0 になって消える`,
      });
      W.blocks.push({ eq: after, note: `${stxt(t)} が ＝ をこえて ${stxt(ng)} になったように見える。これが「移項」` });
      W.numline = { v: t.k === 'n' ? t.v : t.c, s: t.s, unit: t.k === 'x' ? 'x' : '' };
      break;
    }
    case 'comb': {
      const it = w.items,
        sd = w.side === 'L' ? '左辺' : '右辺';
      W.title = `${sd}の計算`;
      W.rule = `ここは方程式の操作ではなく、${sd}の中だけの ふつうの計算。だから等式はこわれない。`;
      let line: string;
      if (it[0].k === 'x') {
        const cs = (it as XTerm[]).map((t, i) => (i === 0 ? (t.s < 0 ? MINUS : '') : t.s < 0 ? ' − ' : ' ＋ ') + pq(t.c, t.fmt));
        line = `${psum(it)} ＝ (${cs.join('')})x ＝ ${ptxt(w.res, true)}`;
      } else line = `${psum(it)} ＝ ${ptxt(w.res, true)}`;
      W.blocks.push({ eq: before }, { html: `<div class="wl"><div class="calc">${line}</div></div>` }, { eq: after });
      break;
    }
    case 'div': {
      const xt = w.xt,
        bt = w.bt,
        dk = () => ({ id: nid(), s: xt.s, v: xt.c });
      W.title = 'なぜ係数でわるの？';
      W.rule = '等式の性質：A ＝ B ならば A ÷ C ＝ B ÷ C（C は 0 でない）';
      W.blocks.push({ eq: before, note: `x に ${w.aT} がかかっている。x だけにしたい` });
      const ql: QuotTerm = { id: nid(), k: 'q', s: 1, numT: clone(xt), dk: dk() };
      const qr: QuotTerm = { id: nid(), k: 'q', s: 1, numT: clone(bt), dk: dk() };
      W.blocks.push({ eq: { L: [ql], R: [qr] }, note: `両辺を ${w.aT} でわる` });
      W.blocks.push({ eq: after, note: `左辺は ${w.aT} ÷ ${w.aT} ＝ 1 で、x だけになった` });
      W.warn = '係数を右辺へ動かすときは、符号は変わらない！ ＝ の上をこえる「移項」とは、ちがう動き。';
      break;
    }
    case 'sign': {
      const split = sol.S[si - 1].eq;
      W.title = '符号をまとめる';
      W.rule = '符号だけを先に計算する<br><span class="m">(+1) ÷ (−1) ＝ −1<br>(−1) ÷ (+1) ＝ −1<br>(−1) ÷ (−1) ＝ +1</span>';
      W.blocks.push({ eq: before, note: '分子や分母に − がある' });
      W.blocks.push({ eq: split, note: '分子と分母の符号を、1× と (−1)× に分けて書く' });
      W.blocks.push({ html: `<div class="wl"><div class="calc big">${w.calc}</div><div class="nt">1 のついた符号の部分だけを計算する</div></div>` });
      W.blocks.push({ eq: after, note: w.rs < 0 ? '答えの −1 を、分数の前に − として出す' : '答えは +1。＋ は書かなくてよい' });
      break;
    }
    case 'reduce': {
      const mid = sol.S[si - 1].eq;
      W.title = '約分';
      W.rule = '約分：分子と分母を 同じ数 でわっても、分数の大きさは変わらない';
      W.blocks.push({ eq: before, note: `分子の ${pq(w.n)} と分母の ${pq(w.d)} は、どちらも ${w.g} でわれる` });
      W.blocks.push({ eq: mid, note: `斜めの線で消して、わった答えを書く：${pq(w.n)} ÷ ${w.g} ＝ ${pq(w.nn)}、${pq(w.d)} ÷ ${w.g} ＝ ${pq(w.dd)}` });
      if (w.dd.n === 1)
        W.blocks.push({
          html: `<div class="wl">${rawEq('<span class="v">x</span>', (w.rs < 0 ? MINUS : '') + fracHTML(pq(w.nn), '1'))}<div class="nt">分母が 1 になった</div></div>`,
        });
      W.blocks.push({ eq: after, note: w.dd.n === 1 ? '分母が 1 の分数は、分子と同じ' : 'これ以上、約分できない' });
      break;
    }
    case 'unit':
      W.title = '分母の 1 をはずす';
      W.rule = '分母が 1 の分数は、分子と同じ（1 でわっても数は変わらない）';
      W.blocks.push({ eq: before }, { eq: after });
      break;
    case 'zero':
      W.title = '0 のわり算';
      W.rule = '0 を、0 でないどんな数でわっても 0';
      W.blocks.push({ eq: before }, { eq: after });
      break;
    default:
      W.blocks.push({ eq: before }, { eq: after });
  }
  return W;
}

/** 数直線の図（移項で符号が反転する理由を見せる）。SVG の文字列を返す。 */
export function numlineSVG(n: WhyNumline): string {
  const v = n.v.n / n.v.d,
    R = Math.max(3, Math.ceil(v) + 1),
    W = 300,
    H = 84,
    pad = 22,
    sx = (x: number): number => pad + ((x + R) / (2 * R)) * (W - 2 * pad),
    y = 52;
  const from = n.s * v,
    to = -from;
  let ticks = '';
  if (R <= 12) for (let i = -R; i <= R; i++) ticks += `<line x1="${sx(i)}" x2="${sx(i)}" y1="${y - 4}" y2="${y + 4}" stroke="currentColor" stroke-width="1"/>`;
  const lab = (x: number): string => `${x < 0 ? MINUS : '+'}${pq(n.v)}${n.unit}`;
  const x1 = sx(from),
    x2 = sx(to),
    mid = (x1 + x2) / 2,
    top = y - Math.min(40, Math.abs(x2 - x1) * 0.45);
  return `<svg class="nl" viewBox="0 0 ${W} ${H}" role="img" aria-label="数直線：${lab(from)} と ${lab(to)} は 0 をはさんで反対"><line x1="${pad - 6}" x2="${W - pad + 6}" y1="${y}" y2="${y}" stroke="currentColor" stroke-width="1.5"/>${ticks}<text x="${sx(0)}" y="${y + 20}" text-anchor="middle" font-size="12" style="fill:currentColor">0</text><path d="M${x1} ${y - 8} Q ${mid} ${top - 8} ${x2} ${y - 8}" fill="none" style="stroke:var(--hl)" stroke-width="2" stroke-dasharray="4 4"/><circle cx="${x1}" cy="${y}" r="6" style="fill:var(--ink-3)"/><circle cx="${x2}" cy="${y}" r="6" style="fill:var(--accent)"/><text x="${x1}" y="${y + 22}" text-anchor="middle" font-size="13" style="fill:var(--ink-2)">${lab(from)}</text><text x="${x2}" y="${y + 22}" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--accent)">${lab(to)}</text></svg><div class="nt" style="text-align:center;font-size:13px;color:var(--ink-2)">符号の反転は「0 をはさんで反対がわ」へうつること</div>`;
}
