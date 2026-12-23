/* 文字式のきまりで書く手（×をはぶく・÷を分数にする など）と、その逆（×・÷ を使って書きなおす）。画面には依存しない。
 *
 * 1つの手（Phase）は「1つの項を、少しだけ書きかえる」関数。Writer が、式の中のすべての項に順に当てて、行にする。
 * 数量を文字で表す型（代金・速さ など）の最後の「きまりどおりに書く」も、ここを使う。 */
import type { Builder } from '../../kit/build.ts';
import { choose } from '../../kit/build.ts';
import type { Line } from './lines.ts';
import type { Why } from '../../kit/theme.ts';
import { coefMx, nMx } from '../../math/num.ts';
import { Q, gcd, qadd, qdecPlaces, qdiv, qmul, type Rat } from './rat.ts';
import { allTerms, bodyMx, err, facTxt, lettersIn, let1, listMx, nid, num, PEN, PLAIN, plainOf, qpow, sumMx, type At, type Fac, type Grp, type It, type Num, type Op, type Sum, type Term } from './tree.ts';
import { wAbc, wCalc, wFrac, wTop, wFront, wInv, wLike, wOmit, wOne, wParen, wPow, wReduce, wSign } from './whys.ts';

/** まちがいの例：項の中身と、一言（符号が変わるときは s） */
interface Bad {
  body: string;
  why: string;
  s?: 1 | -1;
}
interface Hit {
  desc: string;
  /** その手だけの名前（省くと Phase の名前） */
  label?: string;
  why?: Why;
  ng?: Bad[];
}
export interface Phase {
  label: string;
  goal: string;
  /** いくつかの項に同じことをしたときの、まとまりの説明 */
  all: string;
  q: string;
  f: (a: At) => Hit | null;
}

const isN = (x: It): x is It & { f: Num } => x.f.k === 'n';
const isG = (x: It): x is It & { f: Grp } => x.f.k === 'g';
const lists = (t: Term): It[][] => (t.dn ? [t.up, t.dn] : [t.up]);
const with1 = (t: Term, f: Fac, s: string): string => bodyMx(t, { pen: false, fac: new Map([[f, s]]) });
const flip = (t: Term): string => `[${t.dn ? listMx(t.dn, PLAIN) : '1'}/${listMx(t.up, PLAIN)}]`;
/** かっこの中が、項1つ（かけ算・わり算だけ）のかたまりか */
const product = (x: It): boolean => isG(x) && x.f.a.length === 1 && x.f.e === 1;
/** ならびの記号をそろえる。先頭には何も書かない。× が1つでもあれば、ぜんぶ × を書く */
function reop(a: It[]): void {
  const o: Op = a.some((x, i) => i > 0 && x.o === '×') || a[0]?.o === '×' ? '×' : '';
  a.forEach((x, i) => (x.o = i ? o : ''));
}

/* ---- 1つ1つの手 ---- */

const inv: Phase = {
  label: 'わり算をかけ算にする',
  goal: '分数や小数でわる所を、かけ算になおす',
  all: '÷ のうしろの数を逆数にして、かけ算になおす',
  q: 'わり算を、かけ算になおすと？',
  f: ({ t }) => {
    const x = t.up.find((y) => y.o === '÷' && isN(y) && (y.f.dec || y.f.v.d !== 1));
    if (!x || !isN(x)) return null;
    const was = facTxt(x.f),
      old = x.f.v,
      dec = !!x.f.dec;
    x.o = '×';
    x.f.v = qdiv(Q(1), old);
    x.f.dec = false;
    const now = facTxt(x.f);
    return {
      desc: dec ? `$${was}$ は分数で $${nMx(old)}$。だから、$÷${was}$ は $×${now}$ と同じ` : `$÷${was}$ は、逆数をかけて $×${now}$ にする`,
      why: wInv,
      ng: [{ body: with1(t, x.f, was), why: 'かけ算にするときは、うしろの数を逆数にしよう' }],
    };
  },
};
const open: Phase = {
  label: 'かっこをはずす',
  goal: 'かけ算だけのかっこを、はずす',
  all: '中がかけ算だけのかっこは、はずしてよい',
  q: 'かっこをはずすと、どれ？',
  f: ({ t }) => {
    if (t.up.some((x) => x.o === '÷' || x.f.k === 'f') || t.dn) return null;
    const i = t.up.findIndex(product);
    if (i < 0) return null;
    const g = t.up[i].f as Grp,
      n = g.a[0],
      was = facTxt(g);
    if (n.dn || n.up.some((x) => x.o === '÷')) return null;
    const inner = n.up.map((x, j) => (j ? x : { ...x, o: t.up[i].o === '' && i ? ('×' as Op) : t.up[i].o }));
    t.up.splice(i, 1, ...inner);
    if (n.s < 0) t.s = t.s < 0 ? 1 : -1;
    return { desc: `$${was}$ は、かけ算だけのまとまり。かっこが無くても、同じ`, why: wCalc };
  },
};
const frac: Phase = {
  label: '÷ を分数になおす',
  goal: '÷ を使わずに、分数の形で書く',
  all: '÷ のうしろのものを、分母（線の下）に書く',
  q: '÷ を分数になおすと、どれ？',
  f: ({ t, top, only }) => {
    if (!t.up.some((x) => x.o === '÷' || x.f.k === 'f' || (x.f.k === 'g' && product(x) && !!x.f.a[0].dn))) return null;
    const src = t.up,
      up: It[] = [],
      dn: It[] = t.dn ? [...t.dn] : [];
    const sign = t.s;
    let more = false,
      seen = false,
      paren = false;
    const under: string[] = [],
      after: string[] = [];
    let before = '';
    src.forEach((x, i) => {
      const down = x.o === '÷',
        o: Op = x.o === '' && i ? '' : '×';
      if (down) {
        seen = true;
        under.push(facTxt(x.f));
      } else if (seen) {
        more = true;
        after.push(facTxt(x.f));
      } else before += (i ? x.o : '') + facTxt(x.f);
      const put = (a: It[], u: boolean): void => void (u ? up : dn).push(...a.map((y, j) => (j ? y : { ...y, o })));
      if (x.f.k === 'f') {
        put(x.f.n, !down);
        put(x.f.d, down);
      } else if (isG(x) && product(x)) {
        const n = x.f.a[0];
        if (n.up.some((y) => y.o === '÷')) throw err('かっこの中に、かけ算とわり算がまざった式は、2つに分けて入れてください');
        if (down) paren = true;
        put(n.up, !down);
        if (n.dn) put(n.dn, down);
        if (n.s < 0) t.s = t.s < 0 ? 1 : -1;
      } else if (isN(x) && x.f.v.d !== 1 && !x.f.dec) {
        const v = x.f.v;
        if (v.n !== 1 || src.length === 1) put([{ o, f: { ...x.f, v: Q(v.n) } }], !down);
        dn.push({ o, f: num(Q(v.d)) });
      } else put([x], !down);
    });
    if (!up.length) up.push({ o: '', f: num(Q(1)) });
    [up, dn].forEach((a) => {
      a[0].o = '';
      a.forEach((x) => isG(x) && (x.f.bare = false));
      if (a.some((x) => x.o === '×')) reop(a);
    });
    t.up = up;
    t.dn = dn;
    const both = lettersIn(up).filter((v) => lettersIn(dn).includes(v));
    if (both.length) throw err(`分子と分母に同じ文字 ${both[0]} がある式は、中2で習います。ちがう文字にしてください`);
    const ng: Bad[] = [];
    if (more && under.length === 1) ng.push({ body: `[${before}/${under[0]}×${after.join('×')}]`, why: '分母に行くのは、÷ のすぐ後ろのものだけだよ' });
    if (paren && under.length === 1 && dn.length > 1) ng.push({ body: `[${listMx([...up, { ...dn[1], o: '×' }], PLAIN)}/${facTxt(dn[0].f)}]`, why: 'かっこの中は、ぜんぶいっしょに分母へ行くよ' });
    if (isG(up[0]) && up.length === 1 && top && only && up[0].f.a.length > 1) {
      const a = up[0].f.a,
        l = a[a.length - 1];
      ng.push({ body: sumMx(a, { pen: false, swap: new Map([[l, { body: `[${bodyMx(l, PLAIN)}/${listMx(dn, PLAIN)}]` }]]) }), why: 'かっこの中の、どの項もわるよ。分数の線は、分子のはしからはしまで' });
    }
    ng.push({ body: flip(t), why: 'わるほうが分母（下）だよ。上下が逆になっている' });
    ng.push({ body: listMx([...up, ...dn].map((x, i) => ({ ...x, o: i ? '×' : '' })), PLAIN), why: '÷ は、かけ算ではないよ。分数の線を使おう' });
    return {
      desc: more
        ? `分母に行くのは、÷ のすぐ後ろの ${under.map((x) => `$${x}$`).join('、')} だけ。${after.map((x) => `$${x}$`).join('、')} は、分子に残る`
        : under.length
          ? `÷ のうしろの ${under.map((x) => `$${x}$`).join('、')} を、分母（線の下）に書く${t.s === sign ? '' : '。かっこの中の − は、分数の前に出す'}`
          : `分数をかけるときは、分子にかける。分母の $${listMx(dn, PLAIN)}$ は、そのまま`,
      ...(under.length ? {} : { label: '1つの分数にまとめる' }),
      why: under.length ? wFrac(more || paren) : wTop,
      ng,
    };
  },
};
const front: Phase = {
  label: '数を前に書く',
  goal: '数を、文字の前に動かす',
  all: '数を、文字の前に動かす',
  q: '数を前に書くと、どれ？',
  f: ({ t }) => {
    for (const a of lists(t)) {
      const i = a.findIndex((x, j) => isN(x) && j > 0 && !isN(a[j - 1]));
      if (i < 0) continue;
      const was = listMx(a, PLAIN);
      const ns = a.filter(isN),
        os = a.filter((x) => !isN(x)),
        x = a[i].f as Num,
        moved = a
          .filter((y, j) => isN(y) && j >= i)
          .map((y) => `$${facTxt(y.f)}$`)
          .join(' と ');
      a.splice(0, a.length, ...ns, ...os);
      reop(a);
      const ng: Bad[] = [];
      if (x.v.n < 0) ng.push({ body: with1(t, x, nMx(Q(-x.v.n, x.v.d), x.dec)), why: '− も数の一部。符号もいっしょに動かそう' });
      ng.push({ body: with1(t, a[0].f, `${facTxt(a[0].f)}+`).replace('+×', '+'), why: 'かけ算のままだよ。＋ には変わらない' });
      if (a === t.up && !t.dn) ng.push({ body: was, why: '数がまだ、文字の後ろにあるよ' });
      return { desc: `${moved} を、文字の前へ動かす。かけ算だから、順番を入れかえてよい`, why: wFront, ng };
    }
    return null;
  },
};
const calcN: Phase = {
  label: '数どうしを計算する',
  goal: '数は、数どうしで計算しておく',
  all: '数どうしのかけ算を、先に計算する',
  q: '数どうしを計算すると、どれ？',
  f: ({ t }) => {
    for (const a of lists(t)) {
      const ns = a.filter(isN);
      if (!ns.length || (ns.length < 2 && !ns[0].f.e)) continue;
      const src = ns.map((x, i) => (i ? '×' : '') + facTxt(x.f)).join('');
      const vals = ns.map((x) => qpow(x.f.v, x.f.e ?? 1));
      const v = vals.reduce(qmul, Q(1));
      const dec = ns.some((x) => x.f.dec) && qdecPlaces(v) >= 0;
      const f: Num = num(v, dec ? { dec } : {});
      a.splice(0, a.length, { o: '', f }, ...a.filter((x) => !isN(x)));
      const add = vals.reduce(qadd);
      const w = (q: Rat): string => (q.n < 0 ? `(${nMx(q, dec)})` : nMx(q, dec));
      return {
        desc: `$${src}=${nMx(v, dec)}$。文字は、そのまま`,
        why: wCalc,
        ng: [
          ...(ns.length > 1 && add.n && add.n !== v.n ? [{ body: with1(t, f, w(add)), why: 'たし算ではなく、かけ算をするよ' }] : []),
          { body: with1(t, f, w(Q(-v.n, v.d))), why: '負の数の個数を数えて、符号をたしかめよう' },
        ],
      };
    }
    return null;
  },
};
const rank = (x: It): string => (x.f.k === 'n' ? '0' : x.f.k === 'v' ? (x.f.v === 'π' ? '1' : `2${x.f.v}`) : '3');
const abc: Phase = {
  label: '文字の順番をそろえる',
  goal: '文字を、アルファベットの順にならべる',
  all: '文字を、アルファベットの順にならべる',
  q: '文字の順番をそろえると、どれ？',
  f: ({ t }) => {
    for (const a of lists(t)) {
      if (a.some((x) => x.o === '÷')) continue;
      const b = a.map((x, i) => ({ x, i })).sort((p, q) => (rank(p.x) < rank(q.x) ? -1 : rank(p.x) > rank(q.x) ? 1 : p.i - q.i));
      if (b.every((p, i) => p.i === i)) continue;
      const any = a.some((x) => x.o === '×');
      a.splice(0, a.length, ...b.map((p, i) => ({ ...p.x, o: (i && any ? '×' : '') as Op })));
      const grp = a.some(isG) && !a.some((x, i) => x.f.k === 'v' && i && a[i - 1].f.k === 'v' && rank(a[i - 1]) !== rank(x)),
        pi = a.some((x) => x.f.k === 'v' && x.f.v === 'π');
      return { desc: grp ? '文字を、かっこの前に書く' : pi ? '$π$ は決まった数だから、文字より前に書く' : `$${listMx(a.filter((x) => x.f.k === 'v').map((x, i) => ({ ...x, o: i && any ? '×' : '' })), PLAIN)}$ のように、アルファベットの順にする`, why: wAbc };
    }
    return null;
  },
};
const pow: Phase = {
  label: '同じ文字を累乗にする',
  goal: '同じ文字のかけ算を、指数を使って書く',
  all: '同じ文字のかけ算は、かけた個数を右上に書く',
  q: '同じ文字のかけ算は、どう書く？',
  f: ({ t }) => {
    for (const a of lists(t))
      for (let i = 1; i < a.length; i++) {
        const p = a[i - 1].f,
          c = a[i].f;
        const same = p.k === 'v' && c.k === 'v' ? p.v === c.v : p.k === 'g' && c.k === 'g' && plainOf(p.a) === plainOf(c.a);
        if (!same || (p.k !== 'v' && p.k !== 'g') || (c.k !== 'v' && c.k !== 'g')) continue;
        /* 同じ文字が3つ以上ならんでいたら、いちどに累乗にする */
        let e = p.e + c.e,
          k = i + 1;
        for (; k < a.length; k++) {
          const f = a[k].f;
          if (p.k === 'v' && f.k === 'v' && f.v === p.v) e += f.e;
          else break;
        }
        a.splice(i, k - i);
        const one = p.k === 'v' ? p.v : `(${plainOf(p.a)})`;
        p.e = e;
        const lead = a.length > 1 && isN(a[0]) && i - 1 === 1 ? a[0] : null;
        const twice = lead ? null : `${e}${one}`;
        return {
          desc: `$${one}$ を ${e} 回かけているので、右上に小さく $${e}$ と書く`,
          why: p.k === 'v' ? wPow(p.v) : wPow('a'),
          ng: [
            ...(twice ? [{ body: with1(t, p, twice), why: `$${e}${one}$ は「$${one}$ が ${e} つ分」。たし算のときの書き方だよ` }] : []),
            { body: with1(t, p, `${one}^{${e + 1}}`), why: `$${one}$ を何回かけているか、数えてみよう` },
            ...(e > 2 ? [{ body: with1(t, p, `${one}^{${e - 1}}`), why: `$${one}$ を何回かけているか、数えてみよう` }] : []),
            ...(lead ? [{ body: with1(t, p, `${one}×${e}`), why: `指数は、右上に小さく書くよ。$${one}×${e}$ とはちがう` }] : []),
          ],
        };
      }
    return null;
  },
};
const omit: Phase = {
  label: '× をはぶく',
  goal: '× を書かずに、くっつけて書く',
  all: '× をはぶいて、くっつけて書く',
  q: '× をはぶくと、どれ？',
  f: ({ t, first }) => {
    const ls = lists(t).filter((a) => a.some((x) => x.o === '×'));
    const lead = lists(t).map((a) => a[0]).filter((x) => x && isN(x) && x.f.v.n < 0 && !x.f.open && (t.dn || (first && t.s > 0)));
    if (!ls.length) return null;
    ls.forEach((a) => a.forEach((x) => (x.o = '')));
    lead.forEach((x) => isN(x) && (x.f.open = true));
    const a = ls[0],
      n = a.find(isN)?.f,
      rest = a.filter((x) => !isN(x)),
      ng: Bad[] = [];
    if (n && rest.length) {
      const r = listMx(rest, PLAIN),
        k = nMx(Q(Math.abs(n.v.n), n.v.d), n.dec);
      if (n.dec && k.startsWith('0.') && k.endsWith('1') && !t.dn) ng.push({ body: `${n.v.n < 0 ? '-' : ''}${k.slice(0, -1)}${r}`, why: `$${k}$ は、これで1つの数。1 だけをとってはいけないよ` });
      if (!t.dn && n.v.d === 1 && rest.length === 1 && rest[0].f.k === 'v') ng.push({ body: n.v.n < 0 ? `${r}(-${k})` : `${r}${k}`, why: '数は、文字の前に書くよ' });
      if (!t.dn && n.v.n < 0) ng.push({ body: `${k}-${r}`, why: 'かけ算だよ。$-$ は、数の前につく符号' });
      if (!t.dn) ng.push({ body: `${n.v.n < 0 && !n.open ? `(${nMx(n.v, n.dec)})` : nMx(n.v, n.dec)}+${r}`, why: 'はぶけるのは × だけ。＋ に変えてはいけないよ' });
    } else if (rest.length > 1 && !t.dn) ng.push({ body: rest.map((x) => facTxt(x.f)).join('+'), why: 'かけ算だから、＋ にはならないよ' });
    if (t.dn) ng.push({ body: `[${a === t.up ? rest.map((x) => facTxt(x.f)).join('+') || '1' : listMx(t.up, PLAIN)}/${a === t.dn ? rest.map((x) => facTxt(x.f)).join('+') : listMx(t.dn, PLAIN)}]`, why: 'はぶけるのは × だけ。数や記号は、のこすよ' });
    return { desc: '記号の × を消して、くっつけて書く', why: wOmit, ng };
  },
};
const sign: Phase = {
  label: '− を前に出す',
  goal: '符号を、項のいちばん前に書く',
  all: '符号を、項の前に出す',
  q: '符号を整えると、どれ？',
  f: ({ t, first }) => {
    const neg = [...t.up, ...(t.dn ?? [])].filter((x) => isN(x) && x.f.v.n < 0) as (It & { f: Num })[];
    if (!neg.length || (first && t.s > 0 && !t.dn && neg.length === 1)) return null;
    const was = t.s,
      many = neg.length;
    for (const x of neg) {
      x.f.v = Q(-x.f.v.n, x.f.v.d);
      x.f.open = false;
      t.s = t.s < 0 ? 1 : -1;
    }
    const other: Bad = { body: bodyMx(t, PLAIN), s: t.s < 0 ? 1 : -1, why: '負の数の個数を数えよう。1個なら −、2個なら ＋ になるよ' };
    const plus = !first || was < 0;
    return {
      ...(t.dn ? {} : { label: 'かっこをはずす' }),
      desc: t.dn
        ? many === 1 && was > 0
          ? '負の数が1個だから、答えは負。− は、分数の前に書く'
          : t.s > 0
            ? '− が2個で、符号は ＋ になる'
            : '− を、分数の前にまとめる'
        : plus && was > 0
          ? '負の数をたすことは、ひくことと同じ。$+(-)$ は $-$ になる'
          : '負の数をひくことは、たすことと同じ。$-(-)$ は $+$ になる',
      why: wSign,
      ng: [other],
    };
  },
};
const one: Phase = {
  label: '1 を書かない',
  goal: '文字の前の 1 を、はぶく',
  all: '文字の前の 1 は書かない',
  q: '1 をはぶくと、どれ？',
  f: ({ t }) => {
    for (const a of lists(t)) {
      const i = a.findIndex((x) => isN(x) && Math.abs(x.f.v.n) === 1 && x.f.v.d === 1);
      if (i < 0 || (a.length === 1 && a === t.up)) continue;
      const n = (a[i].f as Num).v.n;
      a.splice(i, 1);
      if (a[0]) a[0].o = '';
      if (n < 0) t.s = t.s < 0 ? 1 : -1;
      if (t.dn && !t.dn.length) {
        t.dn = null;
        return { label: '÷1 をはぶく', desc: '1 でわっても、もとと同じ。分母の 1 は書かない', why: wOne(bodyMx(t, PLAIN)) };
      }
      const r = bodyMx(t, PLAIN);
      return {
        desc: n < 0 ? '$-1$ の 1 だけをとって、− は残す' : '1 をかけても変わらないので、1 は書かない',
        why: wOne(t.dn ? 'a' : r),
        ng: [
          ...(n < 0 && !t.dn ? [{ body: r, s: (t.s < 0 ? 1 : -1) as 1 | -1, why: '− まで消してしまっているよ。符号は残そう' }] : []),
          ...(n > 0 && !t.dn ? [{ body: '0', why: '1 をかけても、0 にはならないよ' }] : []),
          ...(t.dn ? [] : [{ body: `1+${r}`, why: '1 をかけているだけ。たし算ではないよ' }]),
        ],
      };
    }
    return null;
  },
};
/** 数の分子・分母を、約分する。1回めは線を引く、2回めは書きなおす */
const cut: Phase = {
  label: '約分する',
  goal: '数の部分を、約分する',
  all: '分子と分母の数を、同じ数でわる',
  q: '約分すると、どれ？',
  f: ({ t }) => {
    if (!t.dn) return null;
    const n = t.up.find(isN)?.f,
      d = t.dn.find(isN)?.f;
    if (!n || !d) return null;
    const drop = (a: It[], f: Num): void => {
      a.splice(a.findIndex((x) => x.f === f), 1);
      if (a[0]) a[0].o = '';
    };
    const tidy = (): void => {
      if (n.v.n === 1 && n.v.d === 1 && t.up.length > 1) drop(t.up, n);
      if (d.v.n === 1 && d.v.d === 1) drop(t.dn!, d);
      if (!t.dn!.length) t.dn = null;
    };
    if (n.cut !== undefined) {
      n.v = Q(n.cut);
      d.v = Q(d.cut ?? 1);
      delete n.cut;
      delete d.cut;
      const over = flip(t);
      tidy();
      return { label: '約分した形に書く', desc: `残った数を書く。${t.dn ? '' : '分母が 1 になったので、分数の線は要らない'}`.trim(), ng: [{ body: t.dn ? flip(t) : over, why: '線の上と下に、どの数が残ったかを見よう' }] };
    }
    if (n.dec || d.dec || n.v.d !== 1) {
      const v = qdiv(n.v, d.v),
        src = `${nMx(n.v, n.dec)}÷${nMx(d.v, d.dec)}`;
      const dec = qdecPlaces(v) >= 0;
      n.v = dec ? v : Q(v.n);
      n.dec = dec;
      d.v = Q(dec ? 1 : v.d);
      d.dec = false;
      tidy();
      return { label: '数どうしを計算する', desc: `数の部分を計算して、$${src}=${nMx(v, dec)}$`, why: wCalc };
    }
    const g = gcd(Math.abs(n.v.n), d.v.n);
    if (g === 1) return null;
    const a = n.v.n,
      b = d.v.n;
    n.cut = a / g;
    d.cut = b / g;
    return { desc: `$${a}$ と $${b}$ を、どちらも $${g}$ でわる`, why: wReduce, ng: [{ body: with1(t, n, `${a / g}`).replace(/\/(\d+)/, `/${b}`), why: '分子と分母を、どちらも同じ数でわろう' }] };
  },
};
const paren: Phase = {
  label: 'かっこをとる',
  goal: '要らなくなったかっこを、とる',
  all: '分数の線がかっこの代わりになるので、かっこは書かない',
  q: 'かっこをとると、どれ？',
  f: ({ t, only, top }) => {
    for (const a of lists(t)) {
      const x = a[0];
      if (a.length !== 1 || !isG(x) || x.f.bare || x.f.e > 1) continue;
      if (!t.dn && !(only && t.s > 0)) continue;
      x.f.bare = true;
      const s = x.f.a,
        l = s[s.length - 1];
      const ng: Bad[] = [];
      if (t.dn && a === t.up && top && only) ng.push({ body: sumMx(s, { pen: false, swap: new Map([[l, { body: `[${bodyMx(l, PLAIN)}/${listMx(t.dn, PLAIN)}]` }]]) }), why: 'これでは、うしろの項だけをわることになるよ' });
      if (t.dn) ng.push({ body: flip(t), why: '上下が逆になっているよ' });
      return { desc: t.dn ? '分数の線が、かっこの代わりになる。だから、かっこは書かない' : 'かけるものが無くなったので、かっこは要らない', why: wParen(a === t.dn), ng };
    }
    return null;
  },
};
export const WRITE: readonly Phase[] = [inv, open, frac, front, calcN, abc, pow, omit, sign, one, cut, paren];

/* ---- ×・÷ を使った式に、もどす手 ---- */

import { wBackFrac, wBackMul, wBackOne, wBackPow } from './backwhys.ts';

export const bFrac: Phase = {
  label: '分数を ÷ になおす',
  goal: '分数の線を、÷ になおす',
  all: '分数の線を、÷ になおす',
  q: '分数を ÷ になおすと、どれ？',
  f: ({ t, top, only }) => {
    const i = t.dn ? -1 : t.up.findIndex((x) => x.f.k === 'f');
    if (!t.dn && i < 0) return null;
    const f = i < 0 ? null : t.up[i].f;
    const n = f && f.k === 'f' ? f.n : t.up,
      d = f && f.k === 'f' ? f.d : t.dn!;
    const sum = n.length === 1 && isG(n[0]) && n[0].f.a.length > 1,
      many = d.length > 1 || (isG(d[0]) && d[0].f.a.length > 1);
    if (sum && isG(n[0])) n[0].f.bare = false;
    const w: Fac = d.length > 1 ? { k: 'g', id: nid('g'), a: [{ id: nid('t'), s: 1, up: d, dn: null }], e: 1 } : isG(d[0]) ? { ...d[0].f, bare: false } : d[0].f;
    const out: It[] = [...n, { o: '÷', f: w }];
    if (i < 0) {
      t.up = out;
      t.dn = null;
    } else t.up.splice(i, 1, ...out.map((x, j) => (j ? x : { ...x, o: t.up[i].o })));
    const ng: Bad[] = [];
    if (sum && isG(n[0]) && top && only) ng.push({ body: `${plainOf(n[0].f.a)}÷${facTxt(w)}`, why: 'これでは、うしろの項だけをわることになるよ' });
    if (many && d.length > 1) ng.push({ body: listMx([...n, ...d.map((x, j) => ({ ...x, o: (j ? '×' : '÷') as Op }))], PLAIN), why: '分母のものは、ぜんぶわる数。まとめるしるしが要るよ' });
    ng.push({ body: `${facTxt(w)}÷${listMx(n, PLAIN)}`, why: '上（分子）÷ 下（分母）の順だよ' });
    return {
      desc: sum || many ? `分数の線は、かっこの代わりをしていた。÷ で書くときは、かっこをつける` : `上（分子）÷ 下（分母）の形に書く`,
      why: wBackFrac(many ? 'dn' : sum ? 'up' : ''),
      ng,
    };
  },
};
export const bOne: Phase = {
  label: 'かくれた 1 を書く',
  goal: 'はぶかれている 1 を、書きもどす',
  all: 'かくれている 1 を書く',
  q: 'かくれた 1 を書くと、どれ？',
  f: ({ t, first }) => {
    if (t.s > 0 || !first || t.up.some(isN) || t.up.some((x) => x.o === '×')) return null;
    const r = bodyMx(t, PLAIN);
    t.s = 1;
    t.up.unshift({ o: '', f: num(Q(-1)) });
    return { desc: `$-${r}$ は、$${r}$ に $-1$ をかけたもの`, why: wBackOne, ng: [{ body: `(-0)${r}`.replace('(-0)', '0'), why: 'かくれているのは 1。0 をかけると 0 になってしまうよ' }, { body: r, s: -1, why: '1 がまだ、かくれたままだよ' }] };
  },
};
export const bMul: Phase = {
  label: '× を書く',
  goal: 'はぶかれている × を、書きもどす',
  all: 'くっついている所に、× を書く',
  q: '× を書きもどすと、どれ？',
  f: ({ t }) => {
    let hit = false;
    for (const a of lists(t))
      a.forEach((x, i) => {
        if (i && x.o === '') {
          x.o = '×';
          hit = true;
        }
      });
    if (!hit) return null;
    const a = t.up.length > 1 ? t.up : (t.dn ?? t.up);
    return {
      desc: '数と文字、文字と文字がくっついている所は、かけ算',
      why: wBackMul,
      ng: [
        { body: a.map((x, i) => (i ? (x.o === '÷' ? '÷' : '+') : '') + facTxt(x.f)).join(''), why: 'くっついているのは、たし算ではなく、かけ算のしるしだよ' },
        { body: a.map((x, i) => (i === 1 ? '-' : i ? x.o : '') + facTxt(x.f)).join(''), why: 'くっついているのは、かけ算のしるしだよ' },
      ],
    };
  },
};
export const bPow: Phase = {
  label: '累乗をかけ算で書く',
  goal: '指数を使わずに、かけ算で書く',
  all: '指数の数だけ、同じものをかける',
  q: '累乗をかけ算で書くと、どれ？',
  f: ({ t }) => {
    for (const a of lists(t)) {
      const i = a.findIndex((x) => (x.f.k === 'v' || x.f.k === 'g') && x.f.e > 1);
      if (i < 0) continue;
      const f = a[i].f as Exclude<Fac, Num | { k: 'f' }>,
        e = f.e,
        one = f.k === 'v' ? f.v : `(${plainOf(f.a)})`;
      f.e = 1;
      const made: It[] = [a[i], ...Array.from({ length: e - 1 }, (): It => ({ o: '×', f: f.k === 'v' ? let1(f.v) : { ...f, id: nid('g'), a: again(f.a) } }))];
      const down = a[i].o === '÷';
      const put: It[] = down ? [{ o: '÷', f: { k: 'g', id: nid('g'), a: [{ id: nid('t'), s: 1, up: made.map((x, j) => (j ? x : { ...x, o: '' })), dn: null }], e: 1 } }] : made;
      a.splice(i, 1, ...put);
      const body = bodyMx(t, PLAIN),
        full = Array.from({ length: e }, () => one).join('×');
      return {
        desc: `$${one}^{${e}}$ は、$${one}$ を ${e} 回かけたもの`,
        why: wBackPow(f.k === 'v' ? f.v : 'a', e),
        ng: [
          { body: body.replace(full, `${one}×${e}`), why: `$${one}×${e}$ は、$${one}$ が ${e} つ分。累乗とはちがうよ` },
          { body: body.replace(full, `${full}×${one}`), why: '指数の数だけ、かけよう。1回多いよ' },
        ],
      };
    }
    return null;
  },
};
/** 同じかっこを、もう1つ書くとき（中の部品の id を、新しくする） */
function again(a: Sum): Sum {
  const s = JSON.parse(JSON.stringify(a)) as Sum;
  const fresh = (x: It): void => {
    x.f.id = nid('c');
    if (x.f.k === 'g') x.f.a.forEach(ft);
    if (x.f.k === 'f') [...x.f.n, ...x.f.d].forEach(fresh);
  };
  const ft = (t: Term): void => {
    t.id = nid('c');
    [...t.up, ...(t.dn ?? [])].forEach(fresh);
  };
  s.forEach(ft);
  return s;
}
export const BACK: readonly Phase[] = [bFrac, bOne, bMul, bPow];

/* ---- 同じ文字の項をまとめる（数量を表す式で、3x+2x や 100+50 が出たとき） ---- */

interface Simple {
  key: string;
  c: Rat;
  dec: boolean;
}
function simple(t: Term): Simple | null {
  if ([...t.up, ...(t.dn ?? [])].some((x) => x.f.k === 'g' || x.f.k === 'f' || x.o !== '')) return null;
  const c = (a: readonly It[]): Rat => a.filter(isN).reduce((r, x) => qmul(r, x.f.v), Q(1));
  const key = (a: readonly It[]): string => listMx(a.filter((x) => !isN(x)), PLAIN);
  return { key: `${key(t.up)}/${key(t.dn ?? [])}`, c: qmul(Q(t.s), qdiv(c(t.up), c(t.dn ?? []))), dec: [...t.up, ...(t.dn ?? [])].some((x) => isN(x) && !!x.f.dec) };
}
/** 1組だけまとめる。まとめるものが無ければ null */
function likeOnce(a: Sum): Hit | null {
  for (let i = 0; i < a.length; i++) {
    const p = simple(a[i]);
    if (!p) continue;
    const idx = a.map((t, j) => ({ j, q: simple(t) })).filter((x) => x.q && x.q.key === p.key);
    if (idx.length < 2) continue;
    const c = idx.reduce((r, x) => qadd(r, x.q!.c), Q(0)),
      dec = idx.some((x) => x.q!.dec) && qdecPlaces(c) >= 0;
    const letters = p.key.split('/')[0];
    const src = idx.map((x, k) => (k && a[x.j].s > 0 ? '+' : '') + plainOf([a[x.j]])).join('');
    const t = a[i],
      up = t.up.filter((x) => !isN(x)),
      dl = (t.dn ?? []).filter((x) => !isN(x)),
      k = Q(Math.abs(c.n), c.d);
    const split = !dec && k.d !== 1 && up.length > 0;
    const n = split ? Q(k.n) : k;
    if (!up.length || n.n !== 1 || n.d !== 1) up.unshift({ o: '', f: num(n, dec ? { dec } : {}) });
    if (split) dl.unshift({ o: '', f: num(Q(k.d)) });
    const now: Term = { id: nid('t'), s: c.n < 0 ? -1 : 1, up, dn: dl.length ? dl : null };
    const drop = new Set(idx.slice(1).map((x) => x.j));
    const next = a.map((x, j) => (j === i ? now : x)).filter((_, j) => !drop.has(j) && !(j === i && c.n === 0));
    a.splice(0, a.length, ...(next.length ? next : [{ ...now, s: 1 as const, up: [{ o: '' as Op, f: num(Q(0)) }], dn: null }]));
    const res = letters && !t.dn ? coefMx(c, letters, true, dec) : plainOf([{ ...now, up: now.up }]);
    return {
      label: letters ? '同じ文字の項をまとめる' : '数どうしをまとめる',
      desc: letters ? `$${src}$ は、文字の部分が同じ。まとめて $${c.n ? res : '0'}$` : `文字の無い数どうしを計算して、$${src}=${nMx(c, dec)}$`,
      why: wLike(letters),
    };
  }
  return null;
}

/* ---- 手を当てて、行にする ---- */

export interface WriterOpt {
  /** 式 → 行 */
  line: (mx: string) => Line;
  /** ぜんぶの手を、1つのまとまりにする（数量を表す型で使う） */
  fold?: { label?: string; goal: string; desc: string; q?: string };
  /** 最後に、同じ文字の項をまとめる */
  collect?: boolean;
  phases?: readonly Phase[];
  /** やってみるの問い（省くと出す） */
  quiz?: boolean;
  /** 文字ごとの色 */
  vpen?: Record<string, string>;
  /** 同じ「なぜ？」を2回出さないための、出したものの名前 */
  seen?: Set<string>;
}
export class Writer {
  readonly b: Builder;
  readonly a: Sum;
  readonly o: WriterOpt;
  private folded = false;
  private readonly seen: Set<string>;
  constructor(b: Builder, a: Sum, o: WriterOpt) {
    this.b = b;
    this.a = a;
    this.o = o;
    this.seen = o.seen ?? new Set();
  }
  mx(): string {
    return sumMx(this.a, { ...PEN, ...(this.o.vpen ? { vpen: this.o.vpen } : {}) });
  }
  get text(): string {
    return plainOf(this.a);
  }
  private fresh(w: Why | undefined): Why | undefined {
    if (!w || this.seen.has(w.title)) return undefined;
    this.seen.add(w.title);
    return w;
  }
  private open(): void {
    const f = this.o.fold!;
    if (!this.folded) this.b.group({ label: f.label ?? '文字式のきまりで書く', goal: f.goal, desc: f.desc });
    this.folded = true;
  }
  /** 手をぜんぶ当てる。1つでも書きかえたら true */
  run(): boolean {
    const before = this.text;
    let any = false;
    for (const ph of this.o.phases ?? WRITE) {
      const rows: { line: Line; hit: Hit; t: Term }[] = [];
      /* 1つ書きかえるたびに木が変わるので、そのつど、はじめから見なおす */
      for (let guard = 0; guard < 40; guard++) {
        let done = true;
        for (const at of allTerms(this.a)) {
          const hit = ph.f(at);
          if (!hit) continue;
          rows.push({ line: this.o.line(this.mx()), hit, t: at.t });
          done = false;
          break;
        }
        if (done) break;
      }
      if (rows.length) any = true;
      this.emit(ph, rows);
    }
    if (this.o.collect)
      for (let h = likeOnce(this.a); h; h = likeOnce(this.a)) {
        any = true;
        this.emit({ label: h.label!, goal: '1つにまとめられる項を、まとめる', all: '', q: '', f: () => null }, [{ line: this.o.line(this.mx()), hit: h, t: this.a[0] }]);
      }
    if (any && this.o.fold && this.o.quiz !== false) this.b.ask(choose(this.o.fold.q ?? '文字式のきまりで書くと、どれ？', `$${this.text}$`, [...finalNg(this.a, before)]));
    return any;
  }
  private emit(ph: Phase, rows: { line: Line; hit: Hit; t: Term }[]): void {
    if (!rows.length) return;
    if (this.o.fold) {
      this.open();
      rows.forEach((r) => this.b.step(r.line, { label: r.hit.label ?? ph.label, desc: r.hit.desc, why: this.fresh(r.hit.why) }));
      return;
    }
    const one = rows.length === 1;
    this.b.group({ label: one ? (rows[0].hit.label ?? ph.label) : ph.label, goal: ph.goal, desc: one ? rows[0].hit.desc : ph.all });
    rows.forEach((r) => this.b.step(r.line, { label: r.hit.label ?? ph.label, desc: r.hit.desc, why: this.fresh(r.hit.why) }));
    if (this.o.quiz === false) return;
    const show = (t: Term, x: Bad): string => `$${sumMx(this.a, { pen: false, swap: new Map([[t, { body: x.body, ...(x.s ? { s: x.s } : {}) }]]) })}$`;
    const lists = rows.map((r) => (r.hit.ng ?? []).map((x): [string, string] => [show(r.t, x), x.why]));
    /* どの項のまちがいも、まぜて出す */
    const ng: [string, string][] = [];
    for (let i = 0; i < 6; i++) for (const l of lists) if (l[i]) ng.push(l[i]);
    this.b.ask(choose(ph.q, `$${this.text}$`, ng.slice(0, 5)));
  }
}

/** できあがりの式の、よくあるまちがい */
function* finalNg(a: Sum, before: string): Generator<[string, string]> {
  const ok = plainOf(a);
  const s = a.map(simple);
  if (a.length > 1 && s.every((x) => x && x.c.d === 1)) {
    const c = s.reduce((r, x) => qadd(r, x!.c), Q(0)),
      l = [...new Set(s.map((x) => x!.key.split('/')[0]).join(''))].sort((x, y) => (x === 'π' ? -1 : y === 'π' ? 1 : x < y ? -1 : 1)).join('');
    /* 累乗のある項は、まぜると形がこわれるので出さない */
    if (c.n && !/[^a-zπ]/.test(l) && s.every((x) => x!.key.endsWith('/'))) yield [`$${coefMx(c, l)}$`, '文字の部分がちがう項は、1つにまとめられないよ'];
  }
  for (const t of a) {
    const show = (body: string, sg?: 1 | -1): string => `$${sumMx(a, { pen: false, swap: new Map([[t, { body, ...(sg ? { s: sg } : {}) }]]) })}$`;
    if (t.dn) yield [show(flip(t)), 'わるほうが分母（下）だよ。上下が逆になっている'];
    const n = t.up.find(isN)?.f,
      r = t.up.filter((x) => !isN(x));
    if (n && r.length === 1 && isG(r[0]) && r[0].f.a.length > 1) {
      const [h, ...rest] = r[0].f.a;
      yield [show(`${facTxt(n)}${bodyMx(h, PLAIN)}${rest.map((x) => (x.s < 0 ? '-' : '+') + bodyMx(x, PLAIN)).join('')}`), 'かっこの中の、どの項にもかけるよ。かっこは残そう'];
    }
    if (n && r.length && n.v.d === 1 && !t.dn && !n.dec) yield [show(`${facTxt(n)}+${listMx(r, PLAIN)}`), 'かけ算だから、× をはぶいて、くっつけて書くよ'];
    if (t.dn && t.up.length > 0) yield [show(listMx([...t.up, ...t.dn].map((x) => ({ ...x, o: '×' as Op })).map((x, i) => (i ? x : { ...x, o: '' as Op })), PLAIN)), 'わり算は、分数の形で書くよ'];
    const pw = t.up.find((x) => x.f.k === 'v' && x.f.e > 1);
    if (pw && pw.f.k === 'v') yield [show(bodyMx(t, { pen: false, fac: new Map([[pw.f as Fac, `${pw.f.v}×${pw.f.e}`]]) })), '同じ文字をかけたときは、累乗だよ'];
    if (!n && r.length > 1 && !t.dn) yield [show(r.map((x) => facTxt(x.f)).join('+')), 'かけ算だから、＋ にはならないよ'];
  }
  if (a.length > 1 && a.some((t) => t.s < 0)) yield [`$${sumMx(a, { pen: false, swap: new Map(a.filter((t) => t.s < 0).map((t) => [t, { s: 1 as const, body: bodyMx(t, PLAIN) }])) })}$`, 'たす所と、ひく所を、もう一度見よう'];
  if (before !== ok) yield [`$${before}$`, '× や ÷ が、まだ残っているよ'];
}
