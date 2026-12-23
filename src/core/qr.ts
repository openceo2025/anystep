/* QRコードを作る（プリントの答えのページに、解説のページへの入口としてのせる）。画面には依存しない。
 *
 * 外の部品やサービスを使わない（子どもの端末から、どこへも通信しないため）。ここで要るのは、短い URL だけなので、
 * 文字はどれもバイトのまま（英数字と記号）、誤り訂正は M（15% くらい、よごれても読める）、大きさは 1〜20型までにしぼってある。
 * きまりは JIS X 0510（ISO/IEC 18004）。 */

/** 型（1〜20）ごとの、誤り訂正の語数（1ブロックあたり）と、ブロックの数。どちらも、誤り訂正 M のもの */
const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];
const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
const MAX_VER = 20;

/** その型で、データと誤り訂正に使えるマス（位置をしめす模様などをのぞく） */
function rawBits(v: number): number {
  let n = (16 * v + 128) * v + 64;
  if (v >= 2) {
    const a = Math.floor(v / 7) + 2;
    n -= (25 * a - 10) * a - 55;
    if (v >= 7) n -= 36;
  }
  return n;
}
const dataBytes = (v: number): number => Math.floor(rawBits(v) / 8) - ECC[v] * BLOCKS[v];

/* ---- 誤り訂正（リード・ソロモン符号。256 個の数の世界での、かけ算とわり算） ---- */
function mul(a: number, b: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((b >>> i) & 1) * a;
  }
  return z;
}
function divisor(n: number): number[] {
  const r: number[] = Array<number>(n - 1).fill(0);
  r.push(1);
  let root = 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      r[j] = mul(r[j], root);
      if (j + 1 < n) r[j] ^= r[j + 1];
    }
    root = mul(root, 2);
  }
  return r;
}
function remainder(data: readonly number[], div: readonly number[]): number[] {
  const r: number[] = div.map(() => 0);
  for (const b of data) {
    const f = b ^ r.shift()!;
    r.push(0);
    div.forEach((c, i) => (r[i] ^= mul(c, f)));
  }
  return r;
}

/** 文字 → マスのならび（true が黒）。まわりの白いふち（4マス分）は入れていない */
export function qr(text: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(text)];
  let v = 1;
  const head = (x: number): number => 4 + (x < 10 ? 8 : 16);
  while (v <= MAX_VER && head(v) + bytes.length * 8 > dataBytes(v) * 8) v++;
  if (v > MAX_VER) throw new Error('長すぎて、QRコードにできない');

  /* ---- 文字をビットにならべる ---- */
  const bits: number[] = [];
  const put = (x: number, n: number): void => {
    for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1);
  };
  put(4, 4);
  put(bytes.length, v < 10 ? 8 : 16);
  bytes.forEach((b) => put(b, 8));
  const cap = dataBytes(v) * 8;
  put(0, Math.min(4, cap - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((s, b) => s * 2 + b, 0));

  /* ---- ブロックに分けて、誤り訂正をつけ、1語ずつまぜる ---- */
  const nb = BLOCKS[v],
    ne = ECC[v],
    raw = Math.floor(rawBits(v) / 8),
    short = Math.floor(raw / nb),
    nShort = nb - (raw % nb);
  const div = divisor(ne);
  const blocks: number[][] = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const d = data.slice(k, k + short - ne + (i < nShort ? 0 : 1));
    k += d.length;
    const e = remainder(d, div);
    if (i < nShort) d.push(-1);
    blocks.push([...d, ...e]);
  }
  const words: number[] = [];
  for (let i = 0; i < blocks[0].length; i++) for (const b of blocks) if (b[i] >= 0) words.push(b[i]);

  /* ---- 決まった模様 ---- */
  const n = v * 4 + 17;
  const m: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false)),
    fixed: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const set = (x: number, y: number, b: boolean): void => {
    m[y][x] = b;
    fixed[y][x] = true;
  };
  for (let i = 0; i < n; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]])
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx,
          y = cy + dy,
          d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4);
      }
  if (v >= 2) {
    const na = Math.floor(v / 7) + 2,
      step = Math.floor((v * 8 + na * 3 + 5) / (na * 4 - 4)) * 2,
      pos = [6];
    for (let p = n - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
    pos.forEach((x, i) =>
      pos.forEach((y, j) => {
        /* 3つのすみは、大きな目印があるので、とばす */
        if ((!i && !j) || (!i && j === na - 1) || (i === na - 1 && !j)) return;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }),
    );
  }
  if (v >= 7) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const b = (v << 12) | r;
    for (let i = 0; i < 18; i++) {
      const on = ((b >>> i) & 1) === 1,
        a = n - 11 + (i % 3),
        c = Math.floor(i / 3);
      set(a, c, on);
      set(c, a, on);
    }
  }
  /** 誤り訂正のレベル（M は 0）と、マスクの番号 */
  const format = (mask: number): void => {
    let r = mask;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((mask << 10) | r) ^ 0x5412;
    const on = (i: number): boolean => ((b >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, on(i));
    set(8, 7, on(6));
    set(8, 8, on(7));
    set(7, 8, on(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, on(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, on(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, on(i));
    set(8, n - 8, true);
  };
  format(0);

  /* ---- データを、右下から、たてにじぐざぐに置く ---- */
  let i = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < n; k++)
      for (let j = 0; j < 2; j++) {
        const x = right - j,
          y = ((right + 1) & 2) === 0 ? n - 1 - k : k;
        if (!fixed[y][x] && i < words.length * 8) {
          m[y][x] = ((words[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
          i++;
        }
      }
  }

  /* ---- 8つのマスクのうち、いちばん読みやすい（同じ色が続かない）ものをえらぶ ---- */
  const MASK: ((x: number, y: number) => boolean)[] = [
    (x, y) => (x + y) % 2 === 0,
    (_x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];
  const flip = (k: number): void => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && MASK[k](x, y)) m[y][x] = !m[y][x];
  };
  let best = 0,
    low = Infinity;
  for (let k = 0; k < 8; k++) {
    flip(k);
    format(k);
    const s = penalty(m);
    if (s < low) [best, low] = [k, s];
    flip(k);
  }
  flip(best);
  format(best);
  return m;
}

/** 読みにくさの点（小さいほどよい） */
function penalty(m: readonly boolean[][]): number {
  const n = m.length;
  let s = 0,
    dark = 0;
  const line = (at: (i: number) => boolean): void => {
    let run = 1;
    for (let i = 1; i <= n; i++) {
      if (i < n && at(i) === at(i - 1)) run++;
      else {
        if (run >= 5) s += run - 2;
        run = 1;
      }
    }
    /* 目印とまちがえやすい、黒白黒黒黒白黒＋白4つ のならび */
    for (let i = 0; i + 10 < n; i++) {
      let b = 0;
      for (let k = 0; k < 11; k++) b = b * 2 + (at(i + k) ? 1 : 0);
      if (b === 0b10111010000 || b === 0b00001011101) s += 40;
    }
  };
  for (let i = 0; i < n; i++) {
    line((k) => m[i][k]);
    line((k) => m[k][i]);
    for (let k = 0; k < n; k++) {
      if (m[i][k]) dark++;
      if (i && k && m[i][k] === m[i - 1][k] && m[i][k] === m[i][k - 1] && m[i][k] === m[i - 1][k - 1]) s += 3;
    }
  }
  return s + Math.floor(Math.abs((dark / (n * n)) * 100 - 50) / 5) * 10;
}

/** QRコードを、SVG にする（白いふちつき） */
export function qrSVG(text: string): string {
  const m = qr(text),
    n = m.length + 8;
  let d = '';
  m.forEach((r, y) => r.forEach((b, x) => (d += b ? `M${x + 4} ${y + 4}h1v1h-1z` : '')));
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-hidden="true"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
