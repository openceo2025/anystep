/* まとめ（要点）の画面。きまり・公式を、式・図・動かせる図（ラボ）で見せる。中身はステップ定義の points から。 */
import { $, showScreen } from '../core/dom.ts';
import { IC } from '../core/icons.ts';
import { track } from '../core/metrics.ts';
import type { Lab, Point } from '../kit/theme.ts';
import { lineHTML } from '../kit/line.ts';
import type { Vals } from '../kit/vals.ts';
import { rich, richText } from '../math/m.ts';
import { createStage, type Stage } from './stage.ts';
import { fitBox, onRefit } from './view.ts';

export interface PointHandlers {
  back(): void;
  /** 例題を動きで見る */
  example(v: Vals): void;
}
let built = false;
let points: Point[] = [];
let handlers: PointHandlers;
const stages: Stage[] = [];

export function initPoints(ps: Point[], h: PointHandlers): void {
  points = ps;
  handlers = h;
  $('pt-back').onclick = () => handlers.back();
  onRefit(() => stages.forEach((s) => s.refit()));
}

export function openPoints(): void {
  showScreen('points');
  if (!built) {
    built = true;
    build();
  } else stages.forEach((s) => s.refit());
}

function build(): void {
  const list = $('pt-list');
  list.innerHTML = points
    .map(
      (p, i) =>
        `<article class="ptcard" data-i="${i}"><h3><span class="wn">${i + 1}</span><span>${rich(p.title)}</span></h3><div class="pttext">${rich(p.text)}</div>${p.lines ? `<div class="eqbox ptlines">${p.lines.map((l, n) => lineHTML(l, n)).join('')}</div>` : ''}${p.fig || p.play || p.lab ? '<div class="ptfig"></div>' : ''}${p.play ? `<button class="again">${IC.play}もう一度見る</button>` : ''}${p.lab ? '<div class="lab"></div>' : ''}${p.warn ? `<div class="warnbox">${rich(p.warn)}</div>` : ''}${p.ex ? `<button class="exbtn">${IC.play}例題を動きで見る</button>` : ''}</article>`,
    )
    .join('');
  list.querySelectorAll<HTMLElement>('.eqbox').forEach(fitBox);
  points.forEach((p, i) => {
    const card = list.querySelector<HTMLElement>(`.ptcard[data-i="${i}"]`)!;
    const host = card.querySelector<HTMLElement>('.ptfig');
    if (host) {
      const st = createStage(host);
      stages.push(st);
      if (p.lab) mountLab(card.querySelector<HTMLElement>('.lab')!, st, p.lab);
      else if (p.play) {
        const play = p.play;
        st.show(play[play.length - 1]);
        const run = (): void => void playScenes(st, play);
        card.querySelector<HTMLElement>('.again')!.onclick = run;
        whenSeen(host, run);
      } else st.show(p.fig!);
    }
    const ex = card.querySelector<HTMLElement>('.exbtn');
    if (ex)
      ex.onclick = () => {
        track('point_ex', { i });
        handlers.example(p.ex!);
      };
  });
}

const playing = new WeakMap<Stage, number>();
/** シーンを順に動かす。途中でもう一度呼ばれたら、前のものはやめる */
export async function playScenes(st: Stage, list: Scene[], ms: number = 1000, gap: number = 700): Promise<void> {
  const run = (playing.get(st) ?? 0) + 1;
  playing.set(st, run);
  st.show(list[0]);
  /* data-playing：いま動いているという印（画面写真をとる道具やテストが、終わるのを待てるように） */
  st.el.dataset.playing = '1';
  for (let i = 1; i < list.length; i++) {
    await new Promise((r) => setTimeout(r, gap));
    if (playing.get(st) !== run || !st.el.isConnected) return;
    await st.to(list[i], { ms });
    if (playing.get(st) !== run) return;
  }
  delete st.el.dataset.playing;
}
type Scene = NonNullable<Point['fig']>;

/** はじめて画面に入ったときに1回だけ動かす */
export function whenSeen(el: HTMLElement, f: () => void): void {
  if (typeof IntersectionObserver !== 'function') {
    f();
    return;
  }
  const io = new IntersectionObserver(
    (es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      f();
    },
    { threshold: 0.6 },
  );
  io.observe(el);
}

/** 動かせる図：スライダーと、指で動かせる点 */
function mountLab(box: HTMLElement, st: Stage, lab: Lab): void {
  const v: Record<string, number> = Object.fromEntries(lab.params.map((p) => [p.id, p.init]));
  const show = (x: number, p: Lab['params'][number]): string => (p.fmt ? p.fmt(x) : String(Math.round(x * 1000) / 1000)).replace(/^-/, '−');
  /* 名前と値が長いと、つまみの線が短くなって動かしにくい。そのときは、名前と値を上の段に出して、つまみを1段ぜんぶの幅にする */
  const em = (s: string): number => [...s].reduce((n, c) => n + (c < '\u0250' ? 0.56 : 1), 0);
  const roomy = (p: Lab['params'][number]): string => {
    const w = em(richText(p.name)) * 14.5 + Math.max(...[p.min, p.init, p.max].map((x) => em(show(x, p)))) * 18;
    return w > 96 ? ' two' : w > 62 ? ' two-s' : '';
  };
  box.innerHTML = `${lab.hint ? `<p class="labhint">${IC.hand}<span>${rich(lab.hint)}</span></p>` : ''}<div class="labsay" aria-live="polite"></div>${lab.params
    .map(
      (p) =>
        `<div class="labp${roomy(p)}" data-p="${p.id}"><span class="ln">${rich(p.name)}</span><button data-d="-1" aria-label="へらす">−</button><input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.init}" aria-label="${p.name.replace(/\$/g, '')}"><button data-d="1" aria-label="ふやす">+</button><output></output></div>`,
    )
    .join('')}`;
  const say = box.querySelector<HTMLElement>('.labsay')!;
  const paint = (move: boolean): void => {
    const s = lab.scene(v);
    if (move) void st.to(s, { ms: 260 });
    else st.show(s);
    say.innerHTML = rich(lab.say(v));
    lab.params.forEach((p) => {
      const row = box.querySelector<HTMLElement>(`[data-p="${p.id}"]`)!;
      row.querySelector('output')!.textContent = show(v[p.id], p);
      const r = row.querySelector('input')!;
      r.value = String(v[p.id]);
      r.style.setProperty('--f', `${((v[p.id] - p.min) / (p.max - p.min)) * 100}%`);
    });
  };
  const clamp = (p: Lab['params'][number], x: number): number => {
    const n = Math.round((x - p.min) / p.step) * p.step + p.min;
    return Math.min(p.max, Math.max(p.min, Math.round(n * 1e6) / 1e6));
  };
  lab.params.forEach((p) => {
    const row = box.querySelector<HTMLElement>(`[data-p="${p.id}"]`)!;
    row.querySelector('input')!.addEventListener('input', (e) => {
      v[p.id] = clamp(p, Number((e.target as HTMLInputElement).value));
      paint(false);
    });
    row.querySelectorAll<HTMLElement>('button').forEach((b) => {
      b.onclick = () => {
        v[p.id] = clamp(p, v[p.id] + Number(b.dataset.d) * p.step);
        paint(true);
      };
    });
  });
  paint(false);
  if (lab.drag)
    st.drags(
      lab.drag.map((d) => ({
        id: d.id,
        move(q) {
          const n = d.move(q, { ...v });
          for (const p of lab.params) if (n[p.id] !== undefined) v[p.id] = clamp(p, n[p.id]);
          paint(false);
        },
      })),
    );
}
