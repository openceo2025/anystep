/* 図の舞台：シーン（src/figure/scene.ts のデータ）を画面に描き、前の図から次の図へなめらかに動かす。
 *
 * どの画面の幅でも、図は幅 343px のつもりで描いてから、全体を同じ割合で拡大・縮小する。
 * こうすると、文字と線の位置の関係がどの端末でも同じになり、テスト（sceneProblems）で確かめたとおりに見える。 */
import { RM } from '../core/dom.ts';
import { BASE_W, ease, elSVG, frameAt, groupAttrs, groupClass, labelHTML, labelOf, sceneHeight, transform, type El, type FrameEl, type P2, type Scene, type Tr, type View } from '../figure/scene.ts';

export interface PlayOpt {
  ms?: number;
  /** 動きを自分で書くとき（t = 0〜1 の図） */
  tween?: (t: number) => Scene;
}
export interface DragOpt {
  id: string;
  move(p: P2): void;
}
export interface Stage {
  readonly el: HTMLElement;
  /** 動かさずに出す（null なら空にする） */
  show(s: Scene | null): void;
  /** いまの図から s へ動かす */
  to(s: Scene, o?: PlayOpt): Promise<void>;
  /** 動いている途中なら、すぐ最後の形にする */
  finish(): void;
  /** 幅が変わったとき */
  refit(): void;
  readonly scene: Scene | null;
  /** 指で動かせる点を決める */
  drags(list: DragOpt[]): void;
}

const SVG = 'http://www.w3.org/2000/svg';
/** 図が動く時間の目安（ミリ秒） */
export const FIG_MS = 1100;

interface Node {
  g: SVGGElement;
  html: string;
  attrs: string;
}
interface Lab {
  d: HTMLElement;
  html: string;
}

/** maxH：図の高さの上限（px）。高さの足りない画面で、図が画面をふさがないように */
export function createStage(host: HTMLElement, opt: { maxH?: () => number } = {}): Stage {
  host.classList.add('stagehost');
  host.innerHTML = '<div class="fig" role="img"><div class="figin"><svg aria-hidden="true"></svg><div class="figls" aria-hidden="true"></div></div></div>';
  const fig = host.firstElementChild as HTMLElement,
    inner = fig.firstElementChild as HTMLElement,
    svg = inner.firstElementChild as SVGSVGElement,
    labs = inner.lastElementChild as HTMLElement;
  const G = new Map<string, Node>(),
    L = new Map<string, Lab>();
  let cur: Scene | null = null;
  let H = 0,
    scale = 1,
    T: Tr | null = null;
  let stop: (() => void) | null = null;
  let handles: { o: DragOpt; el: HTMLElement }[] = [];

  function size(h: number): void {
    H = h;
    const w = host.clientWidth || BASE_W;
    const cap = opt.maxH?.() ?? Infinity;
    scale = Math.min(w / BASE_W, cap / h);
    fig.style.height = `${(h * scale).toFixed(1)}px`;
    inner.style.width = `${BASE_W}px`;
    inner.style.height = `${h}px`;
    inner.style.transform = `translateX(${((w - BASE_W * scale) / 2).toFixed(1)}px) scale(${scale.toFixed(4)})`;
    svg.setAttribute('width', String(BASE_W));
    svg.setAttribute('height', String(h));
    svg.setAttribute('viewBox', `0 0 ${BASE_W} ${h}`);
  }

  function paint(base: Scene, view: View, h: number, els: readonly FrameEl[]): void {
    if (Math.abs(h - H) > 0.05) size(h);
    T = transform({ ...base, view }, BASE_W, h);
    const seenG = new Set<string>(),
      seenL = new Set<string>();
    let prev: Element | null = null;
    for (const { e, draw } of els) {
      const id = e.id;
      if (e.k !== 'txt') {
        seenG.add(id);
        let n = G.get(id);
        if (!n) {
          n = { g: document.createElementNS(SVG, 'g'), html: '', attrs: '' };
          n.g.dataset.id = id;
          G.set(id, n);
        }
        const html = elSVG(e, T, draw),
          attrs = groupAttrs(e);
        if (html !== n.html) {
          n.g.innerHTML = html;
          n.html = html;
        }
        if (attrs !== n.attrs) {
          setAttrs(n.g, e);
          n.attrs = attrs;
        }
        /* ならび順（重なりの上下）を、データの順にそろえる */
        const want: Element | null = prev ? prev.nextElementSibling : svg.firstElementChild;
        if (n.g !== want) svg.insertBefore(n.g, want);
        prev = n.g;
      }
      const l = labelOf(e, T);
      if (l) {
        seenL.add(id);
        if (e.k === 'dim') l.o *= draw;
        const html = labelHTML(l);
        const o = L.get(id);
        if (!o) {
          const box = document.createElement('div');
          box.innerHTML = html;
          const d = box.firstElementChild as HTMLElement;
          labs.appendChild(d);
          L.set(id, { d, html });
        } else if (o.html !== html) {
          /* 位置やこさだけが変わったときは、中身を作り直さない（動いている間は毎コマ通るので） */
          const cut = (s: string): string => s.replace(/ style="[^"]*"/, '');
          if (cut(o.html) !== cut(html)) {
            const box = document.createElement('div');
            box.innerHTML = html;
            const d = box.firstElementChild as HTMLElement;
            o.d.replaceWith(d);
            o.d = d;
          } else o.d.setAttribute('style', /style="([^"]*)"/.exec(html)![1]);
          o.html = html;
        }
      }
    }
    for (const [id, n] of G)
      if (!seenG.has(id)) {
        n.g.remove();
        G.delete(id);
      }
    for (const [id, l] of L)
      if (!seenL.has(id)) {
        l.d.remove();
        L.delete(id);
      }
  }
  function setAttrs(g: SVGGElement, e: El): void {
    g.setAttribute('class', groupClass(e));
    g.style.opacity = e.o !== undefined && e.o < 1 ? String(Math.max(0, e.o)) : '';
  }
  const still = (s: Scene): void => {
    paint(
      s,
      s.view,
      sceneHeight(s, BASE_W),
      s.els.map((e) => ({ e, draw: 1 })),
    );
    fig.setAttribute('aria-label', s.alt);
    placeHandles();
  };
  function placeHandles(): void {
    if (!cur || !T) return;
    for (const h of handles) {
      const e = cur.els.find((x) => x.id === h.o.id);
      if (!e || e.k !== 'dot') {
        h.el.hidden = true;
        continue;
      }
      h.el.hidden = false;
      h.el.style.left = `${T.x(e.p)}px`;
      h.el.style.top = `${T.y(e.p)}px`;
    }
  }

  const st: Stage = {
    el: host,
    get scene() {
      return cur;
    },
    show(s) {
      stop?.();
      cur = s;
      fig.hidden = !s;
      if (s) still(s);
    },
    to(s, o = {}) {
      stop?.();
      const from = cur;
      fig.hidden = false;
      const same = from === s;
      if (RM || (same && !o.tween)) {
        st.show(s);
        return Promise.resolve();
      }
      cur = s;
      fig.setAttribute('aria-label', s.alt);
      const ms = o.ms ?? FIG_MS;
      const h0 = from ? sceneHeight(from, BASE_W) : sceneHeight(s, BASE_W),
        h1 = sceneHeight(s, BASE_W);
      return new Promise((resolve) => {
        const t0 = performance.now();
        let raf = 0,
          over = false;
        const end = (): void => {
          if (over) return;
          over = true;
          cancelAnimationFrame(raf);
          clearTimeout(timer);
          stop = null;
          still(s);
          resolve();
        };
        const tick = (): void => {
          if (over) return;
          const t = (performance.now() - t0) / ms;
          if (t >= 1) {
            end();
            return;
          }
          if (o.tween) {
            const f = o.tween(ease(t));
            paint(
              f,
              f.view,
              h0 + (h1 - h0) * ease(t),
              f.els.map((e) => ({ e, draw: 1 })),
            );
          } else {
            const f = frameAt(from, s, t);
            paint(s, f.view, h0 + (h1 - h0) * ease(t), f.els);
          }
          raf = requestAnimationFrame(tick);
        };
        /* 画面が裏にあるあいだは requestAnimationFrame が止まる。時間が来たら必ず終わるようにする */
        const timer = window.setTimeout(end, ms + 400);
        stop = end;
        tick();
      });
    },
    finish() {
      stop?.();
    },
    refit() {
      if (H && host.clientWidth) size(H);
    },
    drags(list) {
      handles.forEach((h) => h.el.remove());
      handles = list.map((o) => {
        const el = document.createElement('div');
        el.className = 'fighandle';
        inner.appendChild(el);
        el.addEventListener('pointerdown', (ev) => {
          ev.preventDefault();
          el.setPointerCapture(ev.pointerId);
          el.classList.add('on');
        });
        el.addEventListener('pointermove', (ev) => {
          if (!el.hasPointerCapture(ev.pointerId) || !T) return;
          const r = inner.getBoundingClientRect();
          o.move(T.inv((ev.clientX - r.left) / scale, (ev.clientY - r.top) / scale));
        });
        const up = (): void => el.classList.remove('on');
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
        return { o, el };
      });
      placeHandles();
    },
  };
  return st;
}
