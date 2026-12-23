/* キットで書いた単元（Theme）を、シェルが動かせる形（StepDef）に変えて起動する。
 * 単元のファイルは startTheme(theme) を呼ぶだけでよい。 */
import { LEVEL_LOOK, themeOf } from '../catalog.ts';
import { maskMsg } from '../core/metrics.ts';
import type { FigureView, LevelDef, QuizView, StepDef, WhyPart } from '../core/step.ts';
import { MAX_CODE, decodeVals, encodeVals } from '../kit/codec.ts';
import { lineHTML, lineText, type Line } from '../kit/line.ts';
import { makeTools, seeded } from '../kit/rng.ts';
import { solvable } from '../kit/solvable.ts';
import type { KitSolution, KitState, Quiz, Theme, Why } from '../kit/theme.ts';
import type { Vals } from '../kit/vals.ts';
import { mHTML, mx, rich, richText } from '../math/m.ts';
import { startStep } from './app.ts';
import { playScenes } from './points.ts';
import { createStage } from './stage.ts';
import { fitBox, onRefit } from './view.ts';

interface KitProblem<P> {
  p: P;
  v: Vals;
  code: string;
}

function drawLines(box: HTMLElement, lines: readonly Line[]): void {
  box.innerHTML = lines.map((l, i) => lineHTML(l, i)).join('');
  box.classList.toggle('none', !lines.length);
  box.setAttribute('role', 'math');
  box.setAttribute('aria-label', lines.map(lineText).join('、'));
  fitBox(box);
}

function whyPart(w: Why): WhyPart {
  const fills: ((el: HTMLElement) => void)[] = [];
  const note = (n?: string): string => (n ? `<div class="nt">${rich(n)}</div>` : '');
  let h = `<div class="rule">${rich(w.rule)}</div>`;
  w.blocks.forEach((b, i) => {
    const prev = w.blocks[i - 1];
    if ('text' in b) {
      h += `<p class="wt">${rich(b.text)}</p>`;
      return;
    }
    if ('lines' in b) {
      /* 式が続くときは、「こう変わる」の矢印でつなぐ */
      if (prev && 'lines' in prev) h += '<div class="arr">↓</div>';
      h += `<div class="wl"><div class="eqbox" data-w="1"></div>${note(b.note)}</div>`;
      const ls = Array.isArray(b.lines) ? b.lines : [b.lines];
      fills.push((el) => drawLines(el, ls));
      return;
    }
    h += `<div class="wl"><div class="whyfig" data-w="1"></div>${note(b.note)}</div>`;
    fills.push((el) => {
      const st = createStage(el);
      const off = onRefit(() => {
        if (el.isConnected) st.refit();
        else off();
      });
      if ('fig' in b) {
        st.show(b.fig);
        return;
      }
      const run = (): void => void playScenes(st, b.play, b.ms);
      el.title = 'タップでもう一度';
      el.onclick = run;
      run();
    });
  });
  if (w.warn) h += `<div class="warnbox">${rich(w.warn)}</div>`;
  return { title: richText(w.title), html: h, boxes: fills.length, fill: (boxes) => fills.forEach((f, i) => f(boxes[i])) };
}

/** 選択肢の1つ。式だけのもの（$…$ が1つ）は、幅に合わせて大きさを変えられるように式の欄にする */
function choiceHTML(a: string): { html: string; line: boolean } {
  const m = /^\$([^$]+)\$$/.exec(a);
  if (!m) return { html: `<span class="ct">${rich(a)}</span>`, line: false };
  return { html: `<span class="eqbox plain"><span class="eq expr"><span class="side"><span class="mx">${mHTML(mx(m[1]))}</span></span></span></span>`, line: true };
}
/** 選択肢のならびは、問題と手の番号から決める（開き直しても同じ） */
function quizView(q: Quiz, key: string, hint: string): QuizView {
  const all = [{ a: q.ok, ok: true, why: '' }, ...q.ng.map((n) => ({ a: n.a, ok: false, why: n.why }))];
  const order = makeTools(seeded(key)).shuffle(all);
  return {
    q: rich(q.q ?? '次の行は、どれ？'),
    choices: order.map((c) => ({ ...choiceHTML(c.a), ok: c.ok, why: rich(c.why) })),
    good: q.good ? rich(q.good) : '',
    hint,
  };
}

export function kitStep<P>(t: Theme<P>): StepDef<KitProblem<P>, KitState, KitSolution> {
  const info = themeOf(t.id);
  if (!info) throw new Error(`カタログ（src/catalog.ts）に無い単元：${t.id}`);
  const levels: LevelDef[] = info.levels.map((l, i) => ({ lv: i + 1, name: l.name, sub: l.sub, ...LEVEL_LOOK[i], ...(l.icon ? { icon: l.icon } : {}) }));
  return {
    id: t.id,
    name: info.step,
    levels,
    inputTag: { name: '入力した問題', color: '--lv5' },
    homeFoot: '問題は毎回ランダムに出ます',
    newCode: (lv, used) => encodeVals(solvable(t, lv, used)),
    open(code) {
      const v = decodeVals(code);
      if (!v) throw new Error('読めないコード');
      const k = t.kinds.find((x) => x.k === v.k);
      if (!k || v.f.length !== k.f.length || v.o.length !== (k.o?.length ?? 0) || v.o.some((o, i) => !k.o![i].items.some((x) => x.v === o))) throw new Error('この単元に無い型のコード');
      return { p: t.read(v), v, code };
    },
    text: ({ p }) => richText(t.text(p)),
    solve({ p }) {
      const s = t.solve(p);
      /* 説明の文は、シェルでは HTML としてそのまま入る。ここで1回だけ変えておく */
      return { ...s, S: s.S.map((x) => ({ ...x, desc: rich(x.desc) })), G: s.G.map((g) => ({ ...g, goal: richText(g.goal), desc: rich(g.desc) })) };
    },
    draw: (box, s) => drawLines(box, s.lines),
    drawProblem: (box, { p }) => drawLines(box, t.ask(p).lines ?? []),
    promptHTML: ({ p }) => {
      const tx = t.ask(p).text;
      return tx ? rich(tx) : '';
    },
    first: { label: '', legend: () => '' },
    goal: { start: ({ p }) => richText(t.start(p)), done: (sol) => richText(sol.doneGoal ?? 'できた！') },
    done(_p, sol) {
      return { top: `答え <span class="ans">${rich(sol.answer)}</span>`, check: sol.check ? `<div class="check"><b>たしかめ</b>　${rich(sol.check)}</div>` : '' };
    },
    why: (_p, sol, si) => whyPart(sol.S[si].why!),
    hasWhy: (sol, si) => !!sol.S[si].why,
    /* 計測に送る種類の名前。「両辺を4でわる」のように、問題の数が入ることがあるので、取りのぞく */
    whyKind: (s) => maskMsg(s.label),
    figure(sol, si): FigureView | null {
      const s = sol.S[si];
      return s.fig ? { scene: s.fig, tween: s.tween, ms: s.ms } : null;
    },
    quiz(p, sol, gi) {
      const g = sol.G[gi];
      const w = sol.S.find((s) => s.g === gi && s.why)?.why;
      const hint = w ? rich(w.rule) : g.goal;
      return (g.quiz ?? []).map((q, i) => quizView(q, `${p.code}/${gi}/${i}`, hint));
    },
    points: t.points,
    input: {
      kinds: t.kinds,
      draftKey: `as-in-${t.id}`,
      check(v: Vals) {
        t.solve(t.read(v));
        const code = encodeVals(v);
        return code.length > MAX_CODE ? { error: '長すぎます。もう少し短くしてください' } : code;
      },
      first: (v: Vals) => t.solve(t.read(v)).S[0].fig ?? null,
    },
  };
}

export function startTheme<P>(t: Theme<P>): void {
  startStep(kitStep(t));
}
