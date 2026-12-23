/* ホームのカードに出す、単元ごとの小さな図。字を読まなくても「あ、これ学校でやってるやつだ」と分かるように、
 * 教科書でいちばんよく見る形を1つずつ描く。
 *
 * 大きさは 120×76。色は CSS（home.css）が決める：
 *   m 主役の線（領域の色）、x 注目する線（だいだい）、g わき役の細い線（灰）、f・fx うすい塗り、d・dx 点。
 * 線には pathLength="1" をつけてあり、カードが画面に入ったときに、描かれるように出てくる。 */

const L = (d: string, c: string = 'm'): string => `<path class="${c}" d="${d}" pathLength="1"/>`;
const F = (d: string, c: string = 'f'): string => `<path class="${c}" d="${d}"/>`;
const C = (x: number, y: number, r: number, c: string = 'm'): string => `<circle class="${c}" cx="${x}" cy="${y}" r="${r}"${/^(m|x|g)$/.test(c) ? ' pathLength="1"' : ''}/>`;
const D = (x: number, y: number, c: string = 'd', r: number = 3.4): string => C(x, y, r, c);
const T = (x: number, y: number, s: string, c: string = ''): string => `<text class="t ${c}" x="${x}" y="${y}">${s}</text>`;
const box = (x: number, y: number, w: number, h: number, c: string = 'm'): string => (/^(m|x|g)$/.test(c) ? L(`M${x} ${y}h${w}v${h}h${-w}Z`, c) : F(`M${x} ${y}h${w}v${h}h${-w}Z`, c));
/** 項の札 */
const chip = (x: number, y: number, w: number, s: string, c: 'cx' | 'cc' | 'cy' = 'cx'): string => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="20" rx="6"/><text class="t s ${c}t" x="${x + w / 2}" y="${y + 14.5}">${s}</text>`;
/** 座標軸 */
const axes = (ox: number, oy: number): string => L(`M12 ${oy}H110M106 ${oy - 3}l4 3l-4 3`, 'g') + L(`M${ox} 70V6M${ox - 3} 10l3 -4l3 4`, 'g');
const pts = (n: number, cx: number, cy: number, r: number, a: number = -90): [number, number][] => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(((a + (360 / n) * i) * Math.PI) / 180), cy + r * Math.sin(((a + (360 / n) * i) * Math.PI) / 180)]);
const pathOf = (p: [number, number][]): string => `M${p.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L')}Z`;
/** 放物線 y = k(x−ox)²、下が oy。w は右、left は左にのばす長さ（左上に「10月」の文字が入るので、左を短くできる） */
const parab = (ox: number, oy: number, w: number, k: number, left: number = w): string => Array.from({ length: 21 }, (_, i) => -left + (i * (w + left)) / 20).map((x, i) => `${i ? 'L' : 'M'}${(ox + x).toFixed(1)} ${(oy - k * x * x).toFixed(1)}`).join('');
const hyper = (ox: number, oy: number, k: number, s: 1 | -1): string => Array.from({ length: 25 }, (_, i) => 5.6 * 1.092 ** i).map((x, i) => `${i ? 'L' : 'M'}${(ox + s * x).toFixed(1)} ${(oy - (s * k) / x).toFixed(1)}`).join('');

/** √の記号（(x, y) は中の数の左下、w は横線の長さ） */
const rt = (x: number, y: number, w: number, c: string = 'k'): string => L(`M${x - 10} ${y - 5}l2.2 -1.4l3.3 7.4l4.5 -17h${w}`, c);
/** 歯車。z は歯の数、r は歯のつけ根までの長さ、turn は向き（度） */
function gear(cx: number, cy: number, r: number, z: number, turn: number, c: 'm' | 'x'): string {
  const h = 4.6,
    p: [number, number][] = [];
  for (let i = 0; i < z; i++)
    for (const [a, k] of [
      [-0.28, 0],
      [-0.17, h],
      [0.17, h],
      [0.28, 0],
    ]) {
      const t = ((turn + ((i + a) * 360) / z) * Math.PI) / 180;
      p.push([cx + (r + k) * Math.cos(t), cy + (r + k) * Math.sin(t)]);
    }
  return F(pathOf(p), c === 'x' ? 'fx' : 'f') + L(pathOf(p), c) + C(cx, cy, r * 0.28, c);
}

export const ART: Record<string, string> = {
  /* 中1 */
  number: L('M8 46H112M107 42l5 4l-5 4', 'g') + L('M28 42v8M44 42v8M76 42v8M92 42v8', 'g') + L('M60 38v16', 'm') + T(60, 67, '0') + D(28, 46, 'dx', 5) + D(92, 46, 'd', 5) + T(28, 32, '−2', 'xt') + T(92, 32, '+2', 'mt'),
  signed: L('M8 58H112M107 54l5 4l-5 4', 'g') + L('M60 54v8', 'g') + L('M60 40H24M30 35l-6 5l6 5', 'x') + L('M24 22H84M78 17l6 5l-6 5', 'm') + T(44, 34, '−3', 'xt s') + T(54, 16, '+5', 'mt s') + D(84, 58, 'd', 4.4),
  prime: L('M58 20L38 38M66 20L86 38', 'g') + L('M34 50L22 62M42 50L54 62', 'g') + T(62, 17, '12') + C(86, 45, 9, 'fx') + T(86, 50, '3', 'xt') + T(38, 50, '4') + C(20, 66, 8.5, 'fx') + C(56, 66, 8.5, 'fx') + T(20, 71, '2', 'xt') + T(56, 71, '2', 'xt'),
  letters: box(38, 26, 34, 34, 'f') + box(38, 26, 34, 34) + T(55, 50, '<tspan class="i">x</tspan>', 'l mt') + D(55, 14, 'dx', 8.5) + T(55, 18.5, '5', 'w s') + L('M55 23v0', 'x') + T(26, 50, '3', 'l') + T(90, 50, '+ 2', 'l'),
  expression: chip(8, 14, 30, '3<tspan class="i">x</tspan>') + chip(44, 14, 26, '+5', 'cc') + chip(76, 14, 36, '+2<tspan class="i">x</tspan>') + L('M23 38C23 50 40 48 44 52M94 38C94 50 60 48 54 52', 'g') + chip(26, 52, 36, '5<tspan class="i">x</tspan>') + chip(68, 52, 28, '+5', 'cc'),
  pattern: L('M14 26V54M14 26H40M14 54H40M40 26V54') + L('M40 26H66M40 54H66M66 26V54', 'm') + L('M66 26H92M66 54H92M92 26V54', 'x') + [14, 40, 66].map((x) => D(x, 26, 'd', 2.6) + D(x, 54, 'd', 2.6)).join('') + D(92, 26, 'dx', 2.6) + D(92, 54, 'dx', 2.6) + T(106, 45, '…'),
  equation: L('M60 20V62M44 66H76') + L('M22 26L98 26', 'm') + L('M22 26L12 46H32ZM98 26L88 46H108Z', 'g') + chip(8, 40, 28, '<tspan class="i">x</tspan>+3') + chip(86, 40, 24, '7', 'cc') + D(60, 20),
  ratio: box(12, 14, 40, 16, 'f') + box(52, 14, 24, 16, 'fx') + L('M12 14h64v16h-64ZM52 14v16') + box(12, 46, 60, 16, 'f') + box(72, 46, 36, 16, 'fx') + L('M12 46h96v16h-96ZM72 46v16') + T(32, 27, '5', 's') + T(64, 27, '3', 's') + T(42, 59, '10', 's') + T(90, 59, '6', 's'),
  word1: L('M12 52H108') + L('M12 46v12M108 46v12') + L('M22 34C34 22 46 22 56 34M51 33l5 1l1 -5', 'x') + L('M98 34C90 26 80 26 70 34M75 33l-5 1l-1 -5') + D(20, 44, 'dx', 5) + D(100, 44, 'd', 5) + L('M62 46v12', 'g') + T(62, 70, '?', 's'),
  proportion: axes(56, 56) + L('M44 66L108 14') + [67, 78, 89, 100].map((x) => D(x, 66 - ((x - 44) * 52) / 64, 'dx', 3)).join('') + D(56, 56, 'd', 2.6),
  inverse: axes(60, 38) + L(hyper(60, 38, 190, 1)) + L(hyper(60, 38, 190, -1)) + D(74, 24.4, 'dx', 3.2) + L('M60 24.4H74V38', 'x'),
  propuse: gear(41, 38, 20.5, 12, 0, 'm') + gear(84.5, 38, 12.8, 8, 22.5, 'x'),
  move: F('M20 60L44 60L26 26Z') + L('M20 60L44 60L26 26Z') + F('M78 62L98 48L66 28Z', 'fx') + L('M78 62L98 48L66 28Z', 'x') + L('M36 18C52 8 70 10 80 20M75 19l5.4 1.6l.6 -5.6', 'g'),
  construct: L('M24 40H96') + L('M53.3 8.6A43 43 0 0 1 64.7 26M66.7 8.6A43 43 0 0 0 55.3 26M64.7 54A43 43 0 0 1 53.3 71.4M55.3 54A43 43 0 0 0 66.7 71.4', 'g') + L('M60 5V73', 'x') + D(24, 40) + D(96, 40) + D(60, 16.5, 'dx', 3) + D(60, 63.5, 'dx', 3),
  sector: F('M34 58L104 58A70 70 0 0 0 78 3.6Z') + L('M34 58L104 58A70 70 0 0 0 78 3.6Z') + L('M54 58A20 20 0 0 0 46.6 42.4', 'x') + T(71, 51, '50°', 's xt') + D(34, 58, 'd', 2.8),
  space: L('M28 28H72V66H28Z') + L('M28 28L48 12H92V50L72 66M72 28L92 12') + L('M48 12V50H92M48 50L28 66', 'g') + L('M28 28H72', 'x') + L('M92 12V50', 'x'),
  volume: L('M16 24V56C16 66 52 66 52 56V24') + `<ellipse class="f" cx="34" cy="24" rx="18" ry="7"/><ellipse class="m" cx="34" cy="24" rx="18" ry="7" pathLength="1"/>` + L('M68 58L87 14L106 58C106 67 68 67 68 58Z', 'x') + F('M68 58L87 14L106 58C106 67 68 67 68 58Z', 'fx') + L('M68 58C68 50 106 50 106 58', 'g'),
  data: L('M14 64H108', 'g') + [
    [20, 14, 'f'],
    [36, 30, 'f'],
    [52, 46, 'fx'],
    [68, 34, 'f'],
    [84, 18, 'f'],
  ].map(([x, h, c]) => box(x as number, 64 - (h as number), 16, h as number, c as string) + box(x as number, 64 - (h as number), 16, h as number, c === 'fx' ? 'x' : 'm')).join(''),
  /* 中2 */
  poly: box(24, 20, 57, 42, 'f') + L('M24 20h57v42h-57ZM43 20v42M62 20v42M24 41h57') + T(52, 14, '3<tspan class="i">a</tspan>', 's') + T(12, 45, '2<tspan class="i">b</tspan>', 's') + T(101, 46, '6<tspan class="i">ab</tspan>', 'xt'),
  explain: [0, 1, 2].map((r) => [0, 1, 2].map((c) => (r === 1 || c === 1 ? box(31 + c * 20, 9 + r * 20, 18, 18, r === 1 && c === 1 ? 'fx' : 'f') : '') + T(40 + c * 20, 23 + r * 20, String(8 + c + r * 7), 's')).join('')).join('') + L('M50 8h20v20h20v20h-20v20h-20v-20h-20v-20h20Z', 'x'),
  rearrange: F('M8 58H74L42 12Z') + L('M8 58H74L42 12Z') + L('M42 12V58', 'x') + L('M42 51h7v7', 'g') + T(41, 72, '<tspan class="i">a</tspan>', 's') + T(51, 44, '<tspan class="i">h</tspan>', 'xt') + T(98, 40, '<tspan class="i">h</tspan> = ?', 'xt'),
  simul: L('M20 14C12 14 18 36 11 38C18 40 12 62 20 62', 'm') + chip(26, 14, 32, '3<tspan class="i">x</tspan>') + chip(62, 14, 40, '+2<tspan class="i">y</tspan>', 'cy') + chip(26, 42, 32, '5<tspan class="i">x</tspan>') + chip(62, 42, 40, '−2<tspan class="i">y</tspan>', 'cy') + L('M64 60L100 16', 'x'),
  word2: [0, 1, 2].map((i) => D(24 + i * 16, 26, 'dx', 6.5)).join('') + [0, 1].map((i) => D(24 + i * 16, 52, 'd', 6.5)).join('') + L('M78 14C84 14 80 36 86 39C80 42 84 64 78 64', 'g') + T(102, 44, '580円', 'xs'),
  linear: axes(50, 58) + L('M28 55.2L112 9') + L('M50 43.1H82V25.5', 'x') + D(50, 43.1, 'dx') + D(82, 25.5, 'dx'),
  lineq: axes(34, 60) + L('M16 56L106 18') + D(40, 46, 'dx', 4.2) + D(88, 25.6, 'dx', 4.2) + L('M40 46V60M88 25.6V60', 'g'),
  lineuse: axes(38, 62) + L('M38 62L62 32H82L108 13') + L('M62 32H82', 'x') + D(62, 32, 'dx', 3) + D(82, 32, 'dx', 3),
  coordarea: axes(48, 52) + F('M30 60L48 16L98 44Z', 'fx') + L('M30 60L48 16L98 44Z') + D(30, 60, 'd', 3) + D(48, 16, 'd', 3) + D(98, 44, 'd', 3),
  angle: L('M12 24H108M12 54H108') + L('M36 68L84 8') + F('M71 24L87 24A16 16 0 0 0 81 11.5Z', 'fx') + L('M87 24A16 16 0 0 0 81 11.5', 'x') + F('M47 54L63 54A16 16 0 0 0 57 41.5Z', 'fx') + L('M63 54A16 16 0 0 0 57 41.5', 'x'),
  polygon: F(pathOf(pts(6, 60, 39, 31, 0))) + L(pathOf(pts(6, 60, 39, 31, 0))) + (() => {
    const p = pts(6, 60, 39, 31, 0);
    return [2, 3, 4].map((i) => L(`M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}L${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)}`, 'x')).join('');
  })(),
  congruent: F('M12 60H48L22 22Z') + L('M12 60H48L22 22Z') + F('M108 60H72L98 22Z', 'f') + L('M108 60H72L98 22Z') + L('M29 56v8M91 56v8M13 40l7 2M107 40l-7 2', 'x') + L('M22 60A10 10 0 0 0 14.6 50.4M98 60A10 10 0 0 1 105.4 50.4', 'x') + T(60, 46, '≡', 'l'),
  isosceles: F('M30 64H90L60 12Z') + L('M30 64H90L60 12Z') + L('M41 35l8 5M79 35l-8 5', 'x') + L('M44 64A14 14 0 0 0 37 51.9M76 64A14 14 0 0 1 83 51.9', 'x') + L('M60 12V64', 'g'),
  parallelogram: F('M16 60H80L104 18H40Z') + L('M16 60H80L104 18H40Z') + L('M16 60L104 18M80 60L40 18', 'g') + L('M45 57l5 3l-5 3M69 15l5 3l-5 3', 'x') + D(60, 39, 'dx'),
  prob: `<rect class="f" x="18" y="18" width="36" height="36" rx="8"/><rect class="m" x="18" y="18" width="36" height="36" rx="8" pathLength="1"/><rect class="fx" x="66" y="26" width="36" height="36" rx="8"/><rect class="x" x="66" y="26" width="36" height="36" rx="8" pathLength="1"/>` + D(28, 28, 'd', 3) + D(44, 44, 'd', 3) + D(36, 36, 'd', 3) + D(76, 36, 'dx', 3) + D(92, 36, 'dx', 3) + D(76, 52, 'dx', 3) + D(92, 52, 'dx', 3),
  boxplot: L('M12 64H108M20 60v8M40 60v8M60 60v8M80 60v8M100 60v8', 'g') + L('M16 34H40M82 34H104M16 26v16M104 26v16') + box(40, 20, 42, 28, 'f') + box(40, 20, 42, 28) + L('M58 20V48', 'x'),
  /* 中3 */
  expand: box(22, 14, 40, 32, 'f') + box(62, 14, 22, 32, 'fx') + box(22, 46, 40, 18, 'fx') + L('M22 14h62v50h-62ZM62 14v50M22 46h62') + T(42, 35, '<tspan class="i">x</tspan>²') + T(73, 35, '5<tspan class="i">x</tspan>', 's') + T(42, 60, '3<tspan class="i">x</tspan>', 's') + T(73, 60, '15', 's'),
  factor: T(30, 32, '<tspan class="i">x</tspan>²+7<tspan class="i">x</tspan>', 's') + T(30, 48, '+12', 's') + L('M56 38H70M66 34l4.5 4l-4.5 4', 'g') + box(76, 16, 22, 26, 'f') + box(98, 16, 12, 26, 'fx') + box(76, 42, 22, 18, 'fx') + L('M76 16h34v44h-34ZM98 16v44M76 42h34'),
  calcuse: F('M22 10h76v56h-76ZM38 24v28h44v-28Z', 'fx') + L('M22 10h76v56h-76Z') + L('M38 24h44v28h-44Z') + L('M30 17h60v42h-60Z', 'x') + T(60, 43, 'S=<tspan class="i">aℓ</tspan>', 's'),
  root: L('M34 14h52v48h-52Z', 'g') + F('M60 14L86 38L60 62L34 38Z', 'fx') + L('M60 14L86 38L60 62L34 38Z', 'x') + T(60, 43, '2') + L('M60 14L86 38', 'x') + rt(96, 28, 9, 'xk') + T(100.5, 27.5, '2', 'xt s'),
  rootcalc: rt(19, 46, 21) + T(29.5, 45.5, '12', 'l') + L('M50 40H63M59 36l4.5 4l-4.5 4', 'g') + T(78, 45.5, '2', 'l xt') + rt(95, 46, 12) + T(101, 45.5, '3', 'l') + L('M30 54C36 67 70 68 77 55M71.5 57l5.5 -2l1.6 5.6', 'x'),
  quadratic: L('M18 38H42', 'm') + L('M42 38C56 38 56 18 72 18M42 38C56 38 56 58 72 58', 'x') + T(28, 28, '<tspan class="i">x</tspan>²', '') + D(42, 38, 'd') + T(93, 23, '<tspan class="i">x</tspan>=2', '') + T(94, 63, '<tspan class="i">x</tspan>=−3', ''),
  word3: box(20, 12, 80, 54, 'f') + F('M62 12h12v54h-12ZM20 34h80v10h-80Z', 'road') + L('M20 12h80v54h-80Z') + L('M62 12v22h-42M74 12v22h26M62 66v-22h-42M74 66v-22h26', 'x'),
  parabola: axes(60, 62) + L(parab(60, 62, 31, 0.043)) + D(82, 41.2, 'dx') + D(38, 41.2, 'dx') + L('M38 41.2H82', 'g'),
  parabline: axes(56, 60) + F('M56 60L34 39.2L90 10.3Z', 'fx') + L(parab(56, 60, 36, 0.043, 27)) + L('M20 46.4L100 5.2', 'x') + D(34, 39.2, 'dx', 3) + D(90, 10.3, 'dx', 3),
  similar: F('M12 62H42L22 40Z', 'fx') + L('M12 62H42L22 40Z', 'x') + F('M50 62H110L70 18Z') + L('M50 62H110L70 18Z') + L('M38.5 29.5C40 35 45 34 46.5 31C48 28 53 27 54.5 32.5', 'k'),
  ratioline: F('M58 10L20 64H102Z') + L('M58 10L20 64H102Z') + L('M37.9 38.6H80.3', 'x') + L('M57 35.6l5 3l-5 3M57 61l5 3l-5 3', 'x') + D(37.9, 38.6, 'dx', 3) + D(80.3, 38.6, 'dx', 3),
  simarea: F('M60 10L24 66H96Z') + F('M60 10L48 28.7H72Z', 'fx') + L('M60 10L24 66H96Z') + L('M48 28.7H72M36 47.3H84M48 28.7L72 66M72 28.7L48 66M36 47.3L48 66M84 47.3L72 66', 'g') + L('M60 10L48 28.7H72Z', 'x'),
  circle: C(60, 39, 31) + L('M34 55.9L60 8L86 55.9', 'x') + L('M34 55.9L60 39L86 55.9', 'g') + D(60, 39, 'd', 2.6) + D(60, 8, 'dx') + D(34, 55.9, 'd', 3) + D(86, 55.9, 'd', 3) + L('M54.7 17.8A11 11 0 0 0 65.3 17.8', 'x'),
  pythagoras: F('M46 54H70V38Z') + box(46, 54, 24, 21, 'f') + box(70, 38, 16, 16, 'f') + F('M46 54L70 38L54 14L30 30Z', 'fx') + L('M46 54h24v21h-24Z') + L('M70 38h16v16h-16Z') + L('M46 54L70 38L54 14L30 30Z', 'x') + L('M66 54v-4h4', 'g'),
  pythause: L('M22 30H74V66H22ZM22 30L46 14H98V50L74 66M74 30L98 14') + L('M46 14V50H98M46 50L22 66', 'g') + L('M22 66L98 14', 'x') + L('M22 66L98 50', 'g') + D(22, 66, 'dx', 3) + D(98, 14, 'dx', 3),
  sample: C(46, 40, 29) + [
    [32, 28],
    [48, 22],
    [62, 34],
    [28, 46],
    [44, 40],
    [58, 52],
    [40, 58],
  ].map(([x, y], i) => D(x, y, i % 3 === 1 ? 'dx' : 'd', 4)).join('') + L('M72 28L92 20', 'g') + C(98, 18, 13, 'x') + D(94, 16, 'd', 3.2) + D(102, 20, 'dx', 3.2) + D(96, 25, 'd', 2.6),
};

/** 図のない単元（まだ描いていないもの）は、名前の1文字目を出す */
export const artSVG = (id: string, name: string): string => `<svg class="art" viewBox="0 0 120 76" aria-hidden="true">${ART[id] ?? T(60, 50, name.slice(0, 1), 'l')}</svg>`;
