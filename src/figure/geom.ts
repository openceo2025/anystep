/* 図形の計算（点・線・円）。座標は数学の向き（右が +x、上が +y）、角は度（反時計まわりが正）。
 * 画面には依存しない。どの単元の図も、ここの関数で点を求めてから scene.ts の部品にする。 */

export type P2 = readonly [number, number];

export const RAD = Math.PI / 180;
export const add = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: P2, k: number): P2 => [a[0] * k, a[1] * k];
export const dot = (a: P2, b: P2): number => a[0] * b[0] + a[1] * b[1];
export const cross = (a: P2, b: P2): number => a[0] * b[1] - a[1] * b[0];
export const len = (a: P2): number => Math.hypot(a[0], a[1]);
export const dist = (a: P2, b: P2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const unit = (a: P2): P2 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l];
};
/** 左に 90° まわした向き */
export const perp = (a: P2): P2 => [-a[1], a[0]];
/** a から b へ、割合 t の点（t = 0.5 なら中点） */
export const lerpP = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const mid = (a: P2, b: P2): P2 => lerpP(a, b, 0.5);
/** 中心 o から、角 deg（度）の向きに r だけ進んだ点 */
export const polar = (o: P2, r: number, deg: number): P2 => [o[0] + r * Math.cos(deg * RAD), o[1] + r * Math.sin(deg * RAD)];
/** o から p を見た向き（度、0 以上 360 未満） */
export const dirOf = (o: P2, p: P2): number => {
  const d = Math.atan2(p[1] - o[1], p[0] - o[0]) / RAD;
  return d < -1e-9 ? d + 360 : Math.max(0, d);
};
/** o を中心に deg だけまわす */
export const rot = (p: P2, deg: number, o: P2 = [0, 0]): P2 => {
  const c = Math.cos(deg * RAD),
    s = Math.sin(deg * RAD),
    x = p[0] - o[0],
    y = p[1] - o[1];
  return [o[0] + x * c - y * s, o[1] + x * s + y * c];
};
/** 角 AOB の大きさ（度、0〜180） */
export const angleAt = (a: P2, o: P2, b: P2): number => {
  const u = sub(a, o),
    v = sub(b, o);
  return Math.atan2(Math.abs(cross(u, v)), dot(u, v)) / RAD;
};
/** 直線 ab に下ろした垂線の足 */
export const foot = (p: P2, a: P2, b: P2): P2 => {
  const d = sub(b, a);
  return add(a, mul(d, dot(sub(p, a), d) / (dot(d, d) || 1)));
};
/** 直線 ab について対称な点 */
export const reflect = (p: P2, a: P2, b: P2): P2 => {
  const f = foot(p, a, b);
  return [2 * f[0] - p[0], 2 * f[1] - p[1]];
};
/** 直線 ab と直線 cd の交点（平行なら null） */
export const meet = (a: P2, b: P2, c: P2, d: P2): P2 | null => {
  const r = sub(b, a),
    s = sub(d, c),
    k = cross(r, s);
  if (Math.abs(k) < 1e-12) return null;
  return add(a, mul(r, cross(sub(c, a), s) / k));
};
/** 円（中心 o、半径 r）と直線 ab の交点（0〜2個。a から b の向きの順） */
export const lineCircle = (a: P2, b: P2, o: P2, r: number): P2[] => {
  const d = unit(sub(b, a)),
    f = foot(o, a, b),
    h2 = r * r - dist(o, f) ** 2;
  if (h2 < -1e-9) return [];
  const h = Math.sqrt(Math.max(0, h2));
  if (h < 1e-7) return [f];
  return [add(f, mul(d, -h)), add(f, mul(d, h))];
};
/** 2つの円の交点（0〜2個。o1 から o2 を見て左がわが先） */
export const circleCircle = (o1: P2, r1: number, o2: P2, r2: number): P2[] => {
  const d = dist(o1, o2);
  if (d < 1e-12) return [];
  const a = (d * d + r1 * r1 - r2 * r2) / (2 * d),
    h2 = r1 * r1 - a * a;
  if (h2 < -1e-9) return [];
  const u = unit(sub(o2, o1)),
    p = add(o1, mul(u, a)),
    h = Math.sqrt(Math.max(0, h2));
  if (h < 1e-7) return [p];
  return [add(p, mul(perp(u), h)), add(p, mul(perp(u), -h))];
};
export const centroid = (ps: readonly P2[]): P2 => mul(ps.reduce<P2>((s, p) => add(s, p), [0, 0]), 1 / ps.length);
/** 三角形の外心（3点を通る円の中心） */
export const circumcenter = (a: P2, b: P2, c: P2): P2 => {
  const m1 = mid(a, b),
    m2 = mid(b, c);
  return meet(m1, add(m1, perp(sub(b, a))), m2, add(m2, perp(sub(c, b)))) ?? centroid([a, b, c]);
};
/** 三角形の内心（3つの角の二等分線の交点） */
export const incenter = (a: P2, b: P2, c: P2): P2 => {
  const la = dist(b, c),
    lb = dist(c, a),
    lc = dist(a, b),
    s = la + lb + lc;
  return [(la * a[0] + lb * b[0] + lc * c[0]) / s, (la * a[1] + lb * b[1] + lc * c[1]) / s];
};
/** 多角形の面積（反時計まわりなら正） */
export const signedArea = (ps: readonly P2[]): number => ps.reduce((s, p, i) => s + cross(p, ps[(i + 1) % ps.length]), 0) / 2;
export const area = (ps: readonly P2[]): number => Math.abs(signedArea(ps));
/** 3辺の長さから三角形をつくる。底辺 BC を (0,0)-(a,0) に置き、A を上に置く。a = BC、b = CA、c = AB */
export const triSSS = (a: number, b: number, c: number): [P2, P2, P2] => {
  const x = (a * a + c * c - b * b) / (2 * a),
    y = Math.sqrt(Math.max(0, c * c - x * x));
  return [
    [x, y],
    [0, 0],
    [a, 0],
  ];
};
/** 底角 B・C（度）と底辺の長さから三角形をつくる（A, B, C の順） */
export const triAngles = (B: number, C: number, base: number = 1): [P2, P2, P2] => {
  const b: P2 = [0, 0],
    c: P2 = [base, 0];
  const a = meet(b, polar(b, 1, B), c, polar(c, 1, 180 - C)) ?? [base / 2, base];
  return [a, b, c];
};
/** 点の集まりを囲む範囲 */
export const bounds = (ps: readonly P2[]): { x0: number; y0: number; x1: number; y1: number } => ({
  x0: Math.min(...ps.map((p) => p[0])),
  y0: Math.min(...ps.map((p) => p[1])),
  x1: Math.max(...ps.map((p) => p[0])),
  y1: Math.max(...ps.map((p) => p[1])),
});
