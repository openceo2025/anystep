/* 式のアニメーション。
 *
 * 同じ data-id の要素は「同じもの」。前の状態と次の状態をならべて、動きを補間する。
 *   'over'  ：＝の真上まで上がって止まり、符号だけを大きくしてひっくり返す（移項）
 *   'under' ：＝の真下をくぐる。符号はそのまま（係数 → 分母）
 *   'flip'  ：その場で浮き上がって、符号だけをひっくり返す（ひき算をたし算に・かっこをはずす）
 *
 * 何を描くかは draw にまかせる。draw は box の中身を描き、box.style.fontSize を決める
 * （box.dataset.lock があれば、その大きさ以下にする）。
 * 方程式STEP と、キットで作る単元（src/kit/）のどちらも、この動きを使う。 */
import { RM, sleep } from './dom.ts';
import type { Hint } from './step.ts';

/* Hint の型は、エンジンも使うので画面なしのファイル（step.ts）に置いた */
export type { Hint };
export type Draw<T> = (box: HTMLElement, state: T) => void;

export const TM = { base: 1400, rise: 1000, hold: 2100, desc: 1000, uRise: 950, uHold: 900, uDesc: 950, gap: 650, color: 240 };
const EASE = 'cubic-bezier(.45,.05,.3,1)';

/* ---- とばす（動きを、すぐ最後まで進める） ----
 * 動きは「浮く → ひっくり返る → 下りる」のように、いくつもの短い動きの続きでできている。
 * 1コマごとに、いま動いているものを終わらせることをくり返すと、どの順で動いていても、正しい最後の形にたどりつく。 */
let rush = false;
const wakers = new Set<() => void>();
/** 待つ。ただし「とばす」がおされたら、すぐに先へ進む */
export const wait = (ms: number): Promise<void> =>
  rush || ms <= 0
    ? Promise.resolve()
    : new Promise((resolve) => {
        const go = (): void => {
          clearTimeout(t);
          wakers.delete(go);
          resolve();
        };
        const t = setTimeout(go, ms);
        wakers.add(go);
      });
/** いま動いている式を、すぐ最後の形まで進める。calm() を呼ぶまで続く */
export function hurry(root: HTMLElement): void {
  if (rush) return;
  rush = true;
  const tick = (): void => {
    if (!rush) return;
    [...wakers].forEach((f) => f());
    root.getAnimations({ subtree: true }).forEach((a) => {
      try {
        a.finish();
      } catch {
        /* くり返しの動き（目立たせるための点滅など）は終わらせられない。そのままでよい */
      }
    });
    requestAnimationFrame(tick);
  };
  tick();
}
export const calm = (): void => {
  rush = false;
};
const NOTE_FLIP = '符号が反転！';
const NOTE_KEEP = '符号はそのまま';

interface Snap {
  el: HTMLElement;
  cx: number;
  cy: number;
  w: number;
  h: number;
  y: number;
  txt: string;
}
type SideBox = { cx: number; y: number };

function snap(box: HTMLElement): Map<string, Snap> {
  const base = box.getBoundingClientRect(),
    m = new Map<string, Snap>();
  box.querySelectorAll<HTMLElement>('[data-id]').forEach((el) => {
    if (el.closest('.fx')) return;
    const r = el.getBoundingClientRect();
    m.set(el.dataset.id!, {
      el,
      cx: r.left - base.left + r.width / 2,
      cy: r.top - base.top + r.height / 2,
      w: r.width,
      h: r.height,
      y: r.top - base.top,
      txt: el.textContent ?? '',
    });
  });
  return m;
}
function sideBoxes(box: HTMLElement): Record<string, SideBox | undefined> {
  const base = box.getBoundingClientRect(),
    o: Record<string, SideBox | undefined> = {};
  box.querySelectorAll<HTMLElement>('[data-side]').forEach((s) => {
    const kids = [...s.children];
    if (!kids.length) return;
    const a = kids[0].getBoundingClientRect(),
      b = kids[kids.length - 1].getBoundingClientRect();
    o[s.dataset.side!] = { cx: (a.left + b.right) / 2 - base.left, y: Math.min(a.top, b.top) - base.top };
  });
  return o;
}
function idParent(el: HTMLElement, box: HTMLElement | null): string | null {
  let p = el.parentElement;
  while (p && p !== box) {
    if (p.dataset && p.dataset.id) return p.dataset.id;
    p = p.parentElement;
  }
  return null;
}
/** 中身の文字が無く、まわりに合わせてのびる部品（分数の線・√ の線など）。写すときは大きさも写す */
const STRETCH = '.fb,.rl,.rk,.mbr';
function floater(layer: HTMLElement, a: Snap): { w: HTMLElement; inner: HTMLElement } {
  const node = a.el;
  const w = document.createElement('div');
  w.className = 'fly';
  w.style.left = a.cx + 'px';
  w.style.top = a.cy + 'px';
  const inner = node.cloneNode(true) as HTMLElement;
  inner.removeAttribute('style');
  inner.style.position = 'absolute';
  inner.style.transform = 'translate(-50%,-50%)';
  inner.style.whiteSpace = 'nowrap';
  if (node.matches(STRETCH)) {
    /* もとの部品はもう画面に無いので、前に測っておいた大きさを使う */
    inner.style.width = a.w + 'px';
    inner.style.height = a.h + 'px';
  }
  w.appendChild(inner);
  layer.appendChild(w);
  return { w, inner };
}
function hideIds(inner: HTMLElement, test: (id: string) => boolean): void {
  [inner, ...inner.querySelectorAll<HTMLElement>('[data-id]')].forEach((n) => {
    const id = n.dataset && n.dataset.id;
    if (id && n !== inner && test(id)) n.style.visibility = 'hidden';
    n.removeAttribute('data-id');
  });
}
const ownSign = (el: HTMLElement): HTMLElement | null => el.querySelector<HTMLElement>(':scope>.sg,:scope>.k>.sg');

function arcFrames(dx: number, dy: number, lift: number, grow: number): Keyframe[] {
  const f: Keyframe[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14,
      y = dy * t + lift * 4 * t * (1 - t),
      s = 1 + grow * Math.sin(Math.PI * t);
    f.push({ transform: `translate(${dx * t}px,${y}px) scale(${s})` });
  }
  return f;
}
const eio = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
function riseFrames(ax: number, ay: number): Keyframe[] {
  const f: Keyframe[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    f.push({ transform: `translate(${ax * eio(t)}px,${ay * Math.sin((t * Math.PI) / 2)}px) scale(${1 + 0.12 * t})` });
  }
  return f;
}
function descFrames(ax: number, ay: number, dx: number, dy: number): Keyframe[] {
  const f: Keyframe[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    f.push({
      transform: `translate(${ax + (dx - ax) * eio(t)}px,${ay + (dy - ay) * (1 - Math.cos((t * Math.PI) / 2))}px) scale(${1.12 - 0.12 * t})`,
    });
  }
  return f;
}
function note(parent: HTMLElement, text: string, cls: string, top: number): HTMLElement {
  const n = document.createElement('div');
  n.className = 'badge ' + (cls || '');
  n.textContent = text;
  n.style.left = '0px';
  n.style.top = top + 'px';
  parent.appendChild(n);
  n.animate(
    [
      { opacity: 0, transform: 'translate(-50%,-60%)' },
      { opacity: 1, transform: 'translate(-50%,-100%)' },
    ],
    { duration: 260, fill: 'forwards' },
  );
  return n;
}

/* ＝の真上で止まって、符号だけをひっくり返す */
async function signFlip(box: HTMLElement, w: HTMLElement, inner: HTMLElement, b: Snap, em: number, overEq: boolean): Promise<void> {
  let sg = ownSign(inner);
  if (!sg) {
    sg = document.createElement('span');
    sg.className = 'sg';
    sg.textContent = '+';
    const k = inner.querySelector(':scope>.k');
    (k || inner).prepend(sg);
  }
  const nsg = ownSign(b.el),
    newSign = nsg ? nsg.textContent : '+';
  const es = overEq ? box.querySelector('.es') : null;
  if (es) es.classList.add('esHot');
  const bd = note(w, NOTE_FLIP, 'flipb', -em * 1.25);
  sg.classList.add('sgHot');
  await sg.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.9)' }], { duration: 380, easing: 'ease-out', fill: 'forwards' }).finished;
  await wait(300);
  await sg.animate([{ transform: 'scale(1.9) rotateY(0deg)' }, { transform: 'scale(1.9) rotateY(90deg)' }], {
    duration: 330,
    easing: 'ease-in',
    fill: 'forwards',
  }).finished;
  sg.textContent = newSign;
  await sg.animate([{ transform: 'scale(1.9) rotateY(-90deg)' }, { transform: 'scale(1.9) rotateY(0deg)' }], {
    duration: 330,
    easing: 'ease-out',
    fill: 'forwards',
  }).finished;
  await wait(480);
  await sg.animate([{ transform: 'scale(1.9)' }, { transform: 'scale(1)' }], { duration: 280, fill: 'forwards' }).finished;
  sg.classList.remove('sgHot');
  bd.remove();
  if (es) es.classList.remove('esHot');
}
async function holdUnder(box: HTMLElement, w: HTMLElement, em: number): Promise<void> {
  const es = box.querySelector('.es');
  if (es) es.classList.add('esHot');
  const bd = note(w, NOTE_KEEP, 'underb', em * 2.4);
  await wait(TM.uHold);
  bd.remove();
  if (es) es.classList.remove('esHot');
}
async function flight(
  box: HTMLElement,
  layer: HTMLElement,
  a: Snap,
  b: Snap,
  path: 'over' | 'under' | 'flip' | undefined,
  em: number,
  eqc: Snap | undefined,
  B: Map<string, Snap>,
): Promise<void> {
  const { w, inner } = floater(layer, a);
  hideIds(inner, (d) => B.has(d) && !b.el.contains(B.get(d)!.el));
  const dx = b.cx - a.cx,
    dy = b.cy - a.cy;
  if (path) {
    const up = path !== 'under';
    const ax = (path !== 'flip' && eqc ? eqc.cx : (a.cx + b.cx) / 2) - a.cx;
    /* 符号が反転するものは、＝の上でも、その場でも、となりの式とぶつからない高さまで上げる */
    const ay = up ? Math.min(0, dy) - em * (path === 'flip' ? 1.3 : 1.75) : Math.max(0, dy) + em * 1.55;
    await w.animate(riseFrames(ax, ay), { duration: up ? TM.rise : TM.uRise, fill: 'forwards' }).finished;
    if (up) await signFlip(box, w, inner, b, em, path === 'over');
    else await holdUnder(box, w, em);
    await w.animate(descFrames(ax, ay, dx, dy), { duration: up ? TM.desc : TM.uDesc, fill: 'forwards' }).finished;
  } else {
    await w.animate(arcFrames(dx, dy, -em * 0.4, 0.08), { duration: TM.base, easing: EASE, fill: 'forwards' }).finished;
  }
  w.remove();
  b.el.style.visibility = '';
}

/** from の状態から to の状態へ、動きをつけて描きかえる */
export async function morph<T>(box: HTMLElement, draw: Draw<T>, from: T, to: T, hint?: Hint | null): Promise<void> {
  const h: Hint = hint || {};
  draw(box, from);
  const A = snap(box),
    SA = sideBoxes(box),
    fsA = box.style.fontSize;
  draw(box, to);
  if (RM) return;
  const B = snap(box);
  const em = parseFloat(box.style.fontSize) || 24;
  const layer = document.createElement('div');
  layer.className = 'fx';
  layer.style.fontSize = fsA;
  box.appendChild(layer);
  const paths = h.paths || {},
    merges = h.merges || {};
  const mergeSrc = new Set<string>();
  Object.values(merges).forEach((a) => a.forEach((i) => mergeSrc.add(i)));
  const flying = new Set(Object.keys(paths).filter((id) => A.has(id) && B.has(id)));
  const kinds = [...flying].map((id) => paths[id]);
  let lead = 0,
    dur = TM.base;
  if (kinds.includes('over') || kinds.includes('flip')) {
    lead = TM.rise + TM.hold;
    dur = TM.desc;
  } else if (kinds.includes('under')) {
    lead = TM.uRise + TM.uHold;
    dur = TM.uDesc;
  }
  /* 動きの1つが止められても、全体は最後まで進める */
  const jobs: Promise<unknown>[] = [];
  const add = (p: Promise<unknown>): void => {
    jobs.push(p.catch(() => undefined));
  };
  const hidden: HTMLElement[] = [];
  const eqc = B.get('EQ');

  /* 1) ＝をこえる（移項・係数） */
  for (const id of flying) {
    const b = B.get(id)!;
    b.el.style.visibility = 'hidden';
    hidden.push(b.el);
    add(flight(box, layer, A.get(id)!, b, paths[id], em, eqc, B));
  }
  /* 2) まとまる（計算・約分・分配） */
  const mergeTo = new Set<string>();
  for (const [to2, froms] of Object.entries(merges)) {
    const b = B.get(to2);
    if (!b) continue;
    mergeTo.add(to2);
    for (const f of froms) {
      const a = A.get(f);
      if (!a) continue;
      const { w, inner } = floater(layer, a);
      hideIds(inner, (d) => B.has(d));
      const fr = arcFrames(b.cx - a.cx, b.cy - a.cy, -em * 0.55, 0.06);
      fr[fr.length - 1].opacity = 0;
      fr[Math.floor(fr.length * 0.75)].opacity = 0.9;
      add(w.animate(fr, { duration: dur, delay: lead, easing: EASE, fill: 'both' }).finished);
    }
    if (!A.has(to2))
      b.el.animate(
        [
          { opacity: 0, transform: 'scale(.6)' },
          { opacity: 0, transform: 'scale(.6)', offset: 0.55 },
          { opacity: 1, transform: 'scale(1.12)', offset: 0.85 },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: dur, delay: lead, easing: 'ease-out', fill: 'backwards' },
      );
  }
  /* 3) そのまま移動（FLIP） */
  const delta = new Map<string, { dx: number; dy: number }>();
  for (const [id, b] of B) {
    const a = A.get(id);
    if (a && !flying.has(id)) delta.set(id, { dx: a.cx - b.cx, dy: a.cy - b.cy });
  }
  const underFly = (el: HTMLElement): boolean => {
    for (const id of flying) {
      const b = B.get(id)!;
      if (b.el !== el && b.el.contains(el)) return true;
    }
    return false;
  };
  for (const [id, d] of delta) {
    const b = B.get(id)!;
    if (underFly(b.el)) continue;
    const pid = idParent(b.el, box);
    let dx = d.dx,
      dy = d.dy;
    const pd = pid ? delta.get(pid) : undefined;
    if (pd) {
      dx -= pd.dx;
      dy -= pd.dy;
    }
    const a = A.get(id)!;
    const changed = a.txt !== b.txt && !mergeTo.has(id);
    /* 分数の線や √ の線は、長さも前の行から続けて変える */
    const sx = b.el.matches('.fb,.rl') && b.w > 0 && Math.abs(a.w - b.w) > 1 ? ` scaleX(${a.w / b.w})` : '';
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && !changed && !sx) continue;
    add(b.el.animate([{ transform: `translate(${dx}px,${dy}px)${sx}` }, { transform: 'none' }], { duration: dur, delay: lead, easing: EASE, fill: 'backwards' }).finished);
    if (changed && (b.el.classList.contains('tm') || b.el.classList.contains('nm')))
      b.el.animate(
        [{ boxShadow: '0 0 0 0 rgba(255,138,61,0)' }, { boxShadow: '0 0 0 5px rgba(255,138,61,.6)', offset: 0.55 }, { boxShadow: '0 0 0 0 rgba(255,138,61,0)' }],
        { duration: dur * 1.2, delay: lead + dur * 0.4 },
      );
  }
  /* 4) あらわれる */
  for (const [id, b] of B) {
    if (A.has(id) || mergeTo.has(id)) continue;
    const pid = idParent(b.el, box);
    if (pid && !A.has(pid)) continue;
    let inside = false;
    for (const [cid] of A) {
      const c = B.get(cid);
      if (c && c.el !== b.el && b.el.contains(c.el)) {
        inside = true;
        break;
      }
    }
    if (inside) continue;
    b.el.animate(
      [
        { opacity: 0, transform: 'scale(.6)' },
        { opacity: 0, transform: 'scale(.6)', offset: 0.35 },
        { opacity: 1, transform: 'none' },
      ],
      { duration: dur, delay: lead, easing: 'ease-out', fill: 'backwards' },
    );
  }
  /* 5) 消える */
  for (const [id, a] of A) {
    if (B.has(id) || mergeSrc.has(id)) continue;
    const pid = idParent(a.el, null);
    if (pid && (!B.has(pid) || mergeSrc.has(pid))) continue;
    const { w, inner } = floater(layer, a);
    hideIds(inner, (d) => B.has(d) || mergeSrc.has(d));
    add(
      w.animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: `translateY(${-em * 0.5}px) scale(.8)` },
        ],
        { duration: dur * 0.7, delay: lead, easing: 'ease-in', fill: 'both' },
      ).finished,
    );
  }
  /* 両辺に同じ数をかける目印 */
  if (h.badge) {
    for (const s of ['L', 'R']) {
      const sb = SA[s];
      if (!sb) continue;
      const bd = document.createElement('div');
      bd.className = 'badge';
      bd.textContent = h.badge;
      bd.style.left = sb.cx + 'px';
      bd.style.top = sb.y - 2 + 'px';
      layer.appendChild(bd);
      add(
        bd.animate(
          [
            { opacity: 0, transform: 'translate(-50%,-60%)' },
            { opacity: 1, transform: 'translate(-50%,-100%)', offset: 0.2 },
            { opacity: 1, transform: 'translate(-50%,-100%)', offset: 0.8 },
            { opacity: 0, transform: 'translate(-50%,-140%)' },
          ],
          { duration: dur * 1.5, fill: 'forwards' },
        ).finished,
      );
    }
  }
  await Promise.race([Promise.all(jobs), sleep(lead + dur * 1.6 + 2500)]);
  box.getAnimations({ subtree: true }).forEach((a) => {
    try {
      a.finish();
    } catch {
      /* くり返しのアニメーションは finish できない。そのままでよい */
    }
  });
  hidden.forEach((el) => {
    el.style.visibility = '';
  });
  box.querySelectorAll('.esHot').forEach((e) => e.classList.remove('esHot'));
  layer.remove();
}

/** frames[i0] から frames[i1] まで、1手ずつ順に動かす。alive が false を返したら、そこでやめる。 */
export async function playRange<T>(
  box: HTMLElement,
  draw: Draw<T>,
  frames: readonly T[],
  i0: number,
  i1: number,
  hintOf: (frame: T) => Hint | null | undefined,
  alive: () => boolean = () => true,
  /** 式の動きと同時に動かすもの（図）。j は、いま向かっている frames の番号 */
  also?: (j: number) => Promise<void> | undefined,
): Promise<void> {
  if (i0 >= i1) {
    draw(box, frames[i1]);
    return;
  }
  /* 動きの途中で文字サイズが変わらないよう、いちばん長い式に合わせて固定する */
  delete box.dataset.lock;
  let m = Infinity;
  for (let j = i0; j <= i1; j++) {
    draw(box, frames[j]);
    m = Math.min(m, parseFloat(box.style.fontSize));
  }
  if (Number.isFinite(m)) box.dataset.lock = String(m);
  for (let j = i0 + 1; j <= i1; j++) {
    if (!alive()) return;
    await Promise.all([morph(box, draw, frames[j - 1], frames[j], hintOf(frames[j])), also?.(j)]);
    if (j < i1) await wait(RM ? 0 : TM.gap);
  }
}
