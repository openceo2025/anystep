/* 立体を開く動き。糸のとおり道をいっしょに開いて、折れ線がまっすぐになるところを見せる。
 *
 * どれも「開きぐあい t（0〜1）」と「糸のまっすぐさ u（0〜1）」から、そのときの図（わく）を作る。
 * t = 1 の図は、本当の長さの比になっている（文字を置く点は、立体の頂点と同じ名前）。 */
import { dotp, ease, poly, seg } from '../../figure/scene.ts';
import { add3, far3, mul3, view3, type Cam, type P3 } from '../../figure/solid.ts';
import { Fig, RAD, type El, type Look, type P2, type Pane, type Scene } from './fig.ts';

type Net = (t: number, u: number) => Pane;
const lp = (a: number, b: number, t: number): number => a + (b - a) * t;
const ROPE = { pen: 'e' as const, w: 3.4 };

/** 開く動き。文字は、動いているあいだは消しておき、着いてから出す */
export function opening(net: Net, look: (end: boolean) => Look, o: { h?: number } = {}): { fig: Scene; first: Scene; tween: (t: number) => Scene; ms: number } {
  const at = (t: number, l: Look): Scene => new Fig(net(t, 0), l, o).solo();
  const s0 = at(0, look(false)),
    s1 = at(1, look(true));
  const words = (s: Scene, k: number): El[] => (k <= 0 ? [] : s.els.filter((e) => e.k === 'txt').map((e) => ({ ...e, o: k })));
  return {
    fig: s1,
    first: s0,
    ms: 2200,
    tween: (t) => {
      if (t <= 0) return s0;
      if (t >= 1) return s1;
      const s = at(ease(t), { names: '' });
      return { ...s, alt: s1.alt, els: [...s.els.filter((e) => e.k !== 'txt'), ...words(s0, 1 - t / 0.14), ...words(s1, (t - 0.88) / 0.12)] };
    },
  };
}

/* ---- 直方体：となり合う2つの面を開く ---- */

export type Route = 'bf' | 'bc' | 'ef';
/** a は EF、d は FG、h は AE。A から、辺 route を通って G へ */
export function boxNet(a: number, d: number, h: number, route: Route): Net {
  return (t, u) => {
    const w = 90 * t * RAD;
    const [c, s] = [Math.cos(w), Math.sin(w)];
    const p: Record<string, P3> = { A: [0, 0, h], B: [a, 0, h], C: [a, d, h], D: [0, d, h], E: [0, 0, 0], F: [a, 0, 0], G: [a, d, 0], H: [0, d, 0] };
    const old = { ...p };
    let f1: string, f2: string, hinge: [string, string], best: number;
    let cam: Cam;
    if (route === 'bf') {
      p.C = [a + d * s, d * c, h];
      p.G = [a + d * s, d * c, 0];
      [f1, f2, hinge, best] = ['ABFE', 'BCGF', ['B', 'F'], a / (a + d)];
      cam = { yaw: -24 * (1 - t), pitch: 18 * (1 - t) };
    } else if (route === 'ef') {
      p.H = [0, d * c, -d * s];
      p.G = [a, d * c, -d * s];
      [f1, f2, hinge, best] = ['ABFE', 'EFGH', ['E', 'F'], h / (h + d)];
      cam = { yaw: -24 * (1 - t), pitch: 18 * (1 - t) };
    } else {
      p.F = [a + h * s, 0, h - h * c];
      p.G = [a + h * s, d, h - h * c];
      [f1, f2, hinge, best] = ['ABCD', 'BCGF', ['B', 'C'], a / (a + h)];
      cam = { yaw: -24 * (1 - t), pitch: lp(18, 90, t) };
    }
    const V = (n: string): P2 => view3(p[n], cam);
    const loose = best > 0.5 ? best - 0.34 : best + 0.34;
    const k = lp(loose, best, u);
    const [p0, p1] = hinge.map((n) => p[n]);
    const mid = view3([lp(p0[0], p1[0], k), lp(p0[1], p1[1], k), lp(p0[2], p1[2], k)], cam);
    /* 開かない面の辺は、うすくして消していく。もとの場所に残しておく */
    const fade = 1 - t * 1.7;
    const shown = [f1, f2].flatMap((f) => [...f].map((x, i) => [x, f[(i + 1) % 4]].sort().join('')));
    const hidden = 'AB BC CD AD EF FG GH EH AE BF CG DH'.split(' ').filter((e) => !shown.includes(e));
    const face = (id: string, f: string, pen: 'a' | 'c'): El => poly(id, [...f].map(V), { pen, fill: 0.13, w: 2 });
    const back = route === 'ef' ? 1 : 0;
    const body: El[] = [
      ...(fade > 0.02 ? hidden.map((e) => seg(`n-${e}`, view3(old[e[0]], cam), view3(old[e[1]], cam), { w: 1.6, o: fade, dash: /H/.test(e) })) : []),
      face('n-f1', f1, 'a'),
      face('n-f2', f2, 'c'),
      poly('rope', [V('A'), mid, V('G')], { ...ROPE, open: true, ...(back && t < 0.3 ? { o: 0.75 } : {}) }),
      dotp('n-dA', V('A'), { r: 4, pen: 'e' }),
      dotp('n-dG', V('G'), { r: 4, pen: 'e' }),
    ];
    const names = [...new Set([...f1, ...f2])];
    /* 図の大きさが急に変わらないように、消える頂点は、残る点のほうへ少しずつ寄せる */
    const pull = Math.min(1, t * 1.7);
    const ext = Object.keys(old).map((n): P2 => {
      const [x, y] = [view3(old[n], cam), V(names.includes(n) ? n : 'A')];
      return [lp(x[0], y[0], pull), lp(x[1], y[1], pull)];
    });
    return { id: 's', p: Object.fromEntries(names.map((n) => [n, V(n)])), body, ext, alt: t > 0.99 ? `直方体の面 ${f1} と面 ${f2} を開いた図。A と G を結ぶ糸` : '直方体と、その表面を A から G まで通る糸' };
  };
}

/* ---- 角柱・円柱：側面を、ぐるっと1周ぶん開く ---- */

/** n 角柱（1辺 a）。n が 0 なら円柱で、a は底面のまわりの長さ。糸は、上の A から側面を1周して、真下の点まで */
export function tubeNet(n: number, a: number, h: number, foot: string): Net {
  const round = n === 0;
  const m = round ? 36 : n;
  const L = round ? a / m : a;
  /* 1つめの面の向き。0 が、こちらを向いて右へ進む向き */
  const first = round ? -80 : n === 3 ? 0 : -22;
  const bump = (x: number): number => Math.sin(x * Math.PI * 2) * 0.24;
  return (t, u) => {
    const cam: Cam = { yaw: round ? 0 : -8 * (1 - t), pitch: 20 * (1 - t) };
    const q: P2[] = [[0, 0]];
    for (let i = 0; i < m; i++) {
      const g = (first + (360 / m) * i) * (1 - t) * RAD;
      const z = q[i];
      q.push([z[0] + L * Math.cos(g), z[1] + L * Math.sin(g)]);
    }
    const V = (i: number, z: number): P2 => view3([q[i][0], q[i][1], z], cam);
    const zAt = (i: number): number => h * (1 - i / m - (1 - u) * bump(i / m));
    const front = (i: number): boolean => {
      const g = (first + (360 / m) * i) * (1 - t) * RAD;
      return far3([Math.sin(g), -Math.cos(g), 0], cam) < 0.02;
    };
    const order = Array.from({ length: m }, (_, i) => i).sort((x, y) => Number(front(x)) - Number(front(y)));
    const faces = order.map((i) => poly(`n-f${i}`, [V(i, 0), V(i + 1, 0), V(i + 1, h), V(i, h)], { pen: 'a', fill: front(i) ? 0.13 : 0.05, line: false }));
    const lines: El[] = [];
    if (round) {
      lines.push(poly('n-hi', q.map((_, i) => V(i, h)), { open: true, w: 2 }));
      for (const i of order) if (!front(i)) lines.push(seg(`n-lo${i}`, V(i, 0), V(i + 1, 0), { w: 1.4, o: 0.35 }));
        else lines.push(seg(`n-lo${i}`, V(i, 0), V(i + 1, 0), { w: 2 }));
      /* とじている間は、左右のはしの線が見える */
      if (t < 0.5) {
        const xs = q.map((_, i) => V(i, 0)[0]);
        const r = xs.indexOf(Math.max(...xs));
        lines.push(seg('n-or', V(r, 0), V(r, h), { w: 2, o: 1 - t * 2 }));
        const l = xs.indexOf(Math.min(...xs));
        lines.push(seg('n-ol', V(l, 0), V(l, h), { w: 2, o: 1 - t * 2 }));
      }
      lines.push(seg('n-e0', V(0, 0), V(0, h), { w: 2.4, pen: 'g' }), seg(`n-e${m}`, V(m, 0), V(m, h), { w: 2.4, pen: 'g' }));
    } else {
      for (let i = 0; i <= m; i++) lines.push(seg(`n-e${i}`, V(i, 0), V(i, h), { w: 2, ...(i === 0 || i === m ? {} : !front(i) && !front(i - 1) ? { dash: true } : {}) }));
      for (let i = 0; i < m; i++) lines.push(seg(`n-u${i}`, V(i, h), V(i + 1, h), { w: 2 }), seg(`n-w${i}`, V(i, 0), V(i + 1, 0), { w: front(i) ? 2 : 1.6, dash: !front(i) }));
    }
    const rope = Array.from({ length: m }, (_, i) => seg(`rope${i}`, V(i, zAt(i)), V(i + 1, zAt(i + 1)), { ...ROPE, o: front(i) ? 1 : 0.4 }));
    const A2 = 'A′',
      f2 = `${foot}′`;
    const p: Record<string, P2> = { A: V(0, h), [foot]: V(0, 0), ...(t > 0.5 ? { [A2]: V(m, h), [f2]: V(m, 0) } : {}) };
    return {
      id: 's',
      p,
      body: [...faces, ...lines, ...rope, dotp('n-dA', V(0, h), { r: 4, pen: 'e' }), dotp('n-dB', V(m, 0), { r: 4, pen: 'e' })],
      ext: q.flatMap((_, i) => [V(i, 0), V(i, h)]),
      alt: t > 0.99 ? `側面を開いた長方形（よこは、底面のまわりの長さ）。A から ${f2} までの糸` : `${round ? '円柱' : '角柱'}と、側面を1周する糸`,
    };
  };
}

/* ---- 円錐：側面をおうぎ形に開く ---- */

/** r は底面の半径、l は母線。糸は A から側面を1周して、OA の上の、O から m のところまで */
export function coneNet(r: number, l: number, m: number): Net {
  const al0 = Math.asin(r / l),
    half = Math.PI * (r / l);
  const n = 40;
  return (t, u) => {
    const cam: Cam = { yaw: 0, pitch: 20 * (1 - t) };
    const al = lp(al0, Math.PI / 2, t),
      w = (Math.PI / 2) * t;
    const turn = (y: number, z: number): P3 => [0, y * Math.cos(w) - z * Math.sin(w), y * Math.sin(w) + z * Math.cos(w)];
    const ax = turn(0, -1),
      f = turn(-1, 0);
    const B = half / Math.sin(al);
    /* とじているとき、つなぎ目の母線が、右の手前に見えるようにまわしておく */
    const off = -120 * RAD * (1 - t);
    const O: P3 = [0, 0, Math.sqrt(l * l - r * r)];
    const dir = (b: number): P3 => add3(add3(mul3(ax, Math.cos(al)), mul3(f, Math.sin(al) * Math.cos(b))), [Math.sin(al) * Math.sin(b), 0, 0]);
    const at = (i: number, k: number): P3 => add3(O, mul3(dir(-B + (2 * B * i) / n + off), k));
    const V = (p: P3): P2 => view3(p, cam);
    /* 開いたおうぎ形の上の、まっすぐな線（中心からのきょり） */
    const th = 2 * half;
    const straight = (i: number): number => {
      const b = (th * i) / n;
      return (l * m * Math.sin(th)) / (l * Math.sin(b) + m * Math.sin(th - b));
    };
    const rho = (i: number): number => {
      const s = straight(i),
        x = i / n;
      const loose = lp(l, m, x) * (1 - 0.1 * Math.sin(Math.PI * x));
      return lp(loose, s, u);
    };
    const front = (i: number): boolean => {
      const b = -B + (2 * B * (i + 0.5)) / n + off;
      const nrm = add3(add3(mul3(ax, -Math.sin(al)), mul3(f, Math.cos(al) * Math.cos(b))), [Math.cos(al) * Math.sin(b), 0, 0]);
      return t > 0.55 || far3(nrm, cam) < 0;
    };
    const idx = Array.from({ length: n }, (_, i) => i).sort((x, y) => Number(front(x)) - Number(front(y)));
    const top = V(O);
    const rim = Array.from({ length: n + 1 }, (_, i) => V(at(i, l)));
    const body: El[] = [
      ...idx.map((i) => poly(`n-f${i}`, [top, rim[i], rim[i + 1]], { pen: 'a', fill: front(i) ? 0.13 : 0.05, line: false })),
      ...idx.map((i) => seg(`n-r${i}`, rim[i], rim[i + 1], { w: 2, ...(front(i) ? {} : { o: 0.35 }) })),
    ];
    if (t < 0.5) {
      const an = rim.map((p) => Math.atan2(p[0] - top[0], top[1] - p[1]));
      const [a, b] = [an.indexOf(Math.min(...an)), an.indexOf(Math.max(...an))];
      body.push(seg('n-ol', top, rim[a], { w: 2, o: 1 - 2 * t }), seg('n-or', top, rim[b], { w: 2, o: 1 - 2 * t }));
    }
    body.push(seg('n-e0', top, rim[0], { w: 2.4, pen: 'g' }), seg('n-e1', top, rim[n], { w: 2.4, pen: 'g' }));
    body.push(...idx.map((i) => seg(`rope${i}`, V(at(i, rho(i))), V(at(i + 1, rho(i + 1))), { ...ROPE, o: front(i) ? 1 : 0.4 })));
    const E = V(at(n, m));
    body.push(dotp('n-dA', rim[0], { r: 4, pen: 'e' }), dotp('n-dE', E, { r: 4, pen: 'e' }));
    const whole = m === l;
    return {
      id: 's',
      p: { O: top, A: rim[0], ...(t > 0.5 ? { 'A′': rim[n] } : {}), ...(whole ? {} : { M: E }) },
      body,
      ext: rim,
      alt: t > 0.99 ? '円錐の側面を開いたおうぎ形と、その上の糸' : '円錐と、側面を1周する糸',
    };
  };
}

/* ---- 正四面体：となり合う2つの面を開く ---- */

export function tetraNet(): Net {
  const hh = Math.sqrt(3) / 2;
  return (t, u) => {
    const cam: Cam = { yaw: -20 * (1 - t), pitch: 16 * (1 - t) };
    const g = lp(70.53, 180, t) * RAD;
    const p: Record<string, P3> = { B: [0, 0, 0], C: [1, 0, 0], A: [0.5, 0, hh], D: [0.5, hh * Math.sin(g), hh * Math.cos(g)] };
    const V = (n: string): P2 => view3(p[n], cam);
    const M: P2 = view3([lp(0.82, 0.5, u), 0, 0], cam);
    const D0: P3 = [0.5, hh * Math.sin(70.53 * RAD), hh * Math.cos(70.53 * RAD)];
    const fade = 1 - t * 1.7;
    return {
      id: 's',
      p: { A: V('A'), B: V('B'), C: V('C'), D: V('D') },
      body: [
        ...(fade > 0.02 ? [seg('n-ad', V('A'), view3(D0, cam), { w: 1.8, o: fade })] : []),
        poly('n-f1', [V('A'), V('B'), V('C')], { pen: 'a', fill: 0.13, w: 2 }),
        poly('n-f2', [V('B'), V('D'), V('C')], { pen: 'c', fill: 0.13, w: 2, dash: t < 0.2 }),
        poly('rope', [V('A'), M, V('D')], { ...ROPE, open: true }),
        dotp('n-dA', V('A'), { r: 4, pen: 'e' }),
        dotp('n-dD', V('D'), { r: 4, pen: 'e' }),
      ],
      ext: [],
      alt: t > 0.99 ? '正四面体の面 ABC と面 BCD を開いた、ひし形の図。A と D を結ぶ糸' : '正四面体と、表面を A から D まで通る糸',
    };
  };
}
