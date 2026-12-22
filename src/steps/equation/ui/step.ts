/* 方程式STEPのステップ定義。シェル（src/shell/）に、方程式ならではの中身を渡す。 */
import { qeq, type Rat } from '../../../core/rational.ts';
import type { EdNode, StepDef, WhyPart } from '../../../core/step.ts';
import { edChars } from '../../../core/editor.ts';
import { fitBox } from '../../../shell/view.ts';
import { MAX_DEPTH, MAX_LEN, decodeNodes, encodeEquation, encodeNodes } from '../codec.ts';
import { generate, type Level } from '../generate.ts';
import { evalSum, type Equation } from '../model.ts';
import { parseEquation } from '../parse.ts';
import { points } from '../points.ts';
import { practiceView } from '../practice.ts';
import { MINUS, eqText, renderExpr } from '../render.ts';
import { solveSteps, type Solution, type StepState } from '../steps.ts';
import { buildWhy, numlineSVG, type WhyView } from '../why.ts';
import { legendHTML, setEq } from './view.ts';

function vText(q: Rat): string {
  return q.d === 1 ? String(q.n).replace('-', MINUS) : `${q.n < 0 ? MINUS : ''}${Math.abs(q.n)}/${q.d}`;
}

function whyBody(W: WhyView, eq0: Equation): string {
  let h = `<div class="rule">${W.rule}</div>`;
  W.blocks.forEach((b, i) => {
    if ('html' in b) h += b.html;
    else h += `<div class="wl"><div class="eqbox" data-w="1"></div>${b.note ? `<div class="nt">${b.note}</div>` : ''}</div>`;
    if (i < W.blocks.length - 1) h += '<div class="arr">↓</div>';
  });
  if (W.numline) h += numlineSVG(W.numline);
  if (W.legend) h += legendHTML(eq0);
  if (W.warn) h += `<div class="warnbox">${W.warn}</div>`;
  return h;
}

function whyPart(eq0: Equation, sol: Solution, si: number): WhyPart {
  const W = buildWhy(sol, si);
  const eqs = W.blocks.filter((b) => !('html' in b));
  return {
    title: W.title,
    html: whyBody(W, eq0),
    boxes: eqs.length,
    fill(boxes) {
      eqs.forEach((b, i) => {
        const box = boxes[i];
        if ('expr' in b) {
          box.innerHTML = renderExpr(b.expr);
          fitBox(box);
        } else if ('eq' in b) setEq(box, b.eq);
      });
    },
  };
}

/** 「例を入れる」の式：(2x+3)/4 = x − 1/2 */
const EXAMPLE: [EdNode[], EdNode[]] = [[{ t: 'f', n: edChars('(2x+3)'), d: edChars('4') }], [...edChars('x-'), { t: 'f', n: edChars('1'), d: edChars('2') }]];

export const equationStep: StepDef<Equation, StepState, Solution> = {
  id: 'equation',
  name: '方程式STEP',
  levels: [
    { lv: 1, name: '初級', sub: '移項・係数', icon: 'sprout', color: '--lv1', cls: 'c1' },
    { lv: 2, name: '中級', sub: '分配法則', icon: 'bars', color: '--lv2', cls: 'c2' },
    { lv: 3, name: '上級', sub: '小数・分数', icon: 'star', color: '--lv3', cls: 'c3' },
    { lv: 4, name: '鬼', sub: '総合', icon: 'flame', color: '--lv4', cls: 'c4' },
  ],
  inputTag: { name: '入力した問題', color: '--lv5' },
  homeFoot: '問題は毎回ランダムに出ます',
  newCode: (lv) => encodeEquation(generate(lv as Level).eq),
  open(code) {
    const nodes = decodeNodes(code);
    if (!nodes) throw new Error('読めないコード');
    return parseEquation(nodes.L, nodes.R);
  },
  text: eqText,
  solve: solveSteps,
  draw: (box, s) => setEq(box, s.eq),
  drawProblem: setEq,
  first: { label: '項に色をつける', legend: legendHTML },
  goal: { start: 'x だけにする', done: (sol) => (sol.res.none ? null : 'xだけになった！') },
  done(eq0, sol) {
    const r = sol.res;
    if (r.none) return { top: r.all ? 'xにどんな数を入れても成り立つ' : '解なし', check: '' };
    const l = evalSum(eq0.L, r.x),
      rr = evalSum(eq0.R, r.x);
    return {
      top: `答え <span class="m" style="font-family:var(--math);font-size:22px">x = ${vText(r.x)}</span>`,
      check: `<div class="check"><b>たしかめ</b>　はじめの式に x = <span class="m">${vText(r.x)}</span> を入れると<br>左辺 = <span class="m">${vText(l)}</span>、右辺 = <span class="m">${vText(rr)}</span>　${qeq(l, rr) ? '→ 等しい！' : ''}</div>`,
    };
  },
  why: whyPart,
  whyKind: (s) => s.w?.kind ?? 'none',
  quiz: practiceView,
  points,
  /* まとめの例題は、左辺と右辺の2つの欄で書いてある */
  exampleCode: (v) => encodeNodes(v.f[0], v.f[1]),
  input: {
    sides: ['左辺', '右辺'],
    hint: '左辺・右辺をタップして入力',
    fnKeys: `      <button class="fk frk" data-k="frac" id="k-frac"><span class="fracg"><span>a</span><i></i><span>b</span></span>分数</button>
      <button class="fk" data-k="paren" id="k-paren"><span class="g">( )</span>かっこ</button>
      <button class="fk" data-k="x" id="k-x"><span class="g" style="font-style:italic">x</span>文字 x</button>
      <button class="fk" data-k="del" id="k-del"><i data-ic="backspace"></i>削除</button>`,
    example: EXAMPLE,
    draftKey: 'hs-draft',
    check(L, R) {
      /* 読みとりと途中式づくりを通して、解ける式だけを先へ進める（読めなければ UserError） */
      solveSteps(parseEquation(L, R));
      const code = encodeNodes(L, R);
      if (!decodeNodes(code)) {
        /* 共有リンクにできない式：長すぎるか、分数の中の分数が深すぎる */
        return { error: code.length > MAX_LEN ? '式が長すぎます。もう少し短い式にしてください' : `分数の中に分数を入れるのは、${MAX_DEPTH}段までにしてください` };
      }
      return code;
    },
  },
};
