/* 日本語の短い文を、文節の切れ目だけで折り返すようにする。画面には依存しない。
 *
 * ブラウザは、日本語をどの字の間でも折り返すので、「方／程式」のように言葉の途中で切れることがある。
 * CSS の word-break:auto-phrase は iPhone（Safari）では使えないので、切ってよい所を自分で決める。
 *   phraseHTML … 見出しやカードの一言のような、短い文
 *   wrapHTML   … 説明の文（src/math/m.ts の rich）。長い文節は、もっとこまかく切って、せまい欄でもはみ出さないようにする
 * 測ってみると、何もしないと、iPhone では行の変わり目の3分の1が、ことばの途中だった。文節で切ると、30分の1くらいになる。 */

const KANJI = /[一-龥々〆ァ-ヶA-Za-z0-9０-９√「『（(]/;
/** 文節に分ける。「を」と読点のあとはいつでも、ほかの助詞のあとは、次が漢字・カタカナ・数・かっこのときに切る */
export function phrases(s: string): string[] {
  const out: string[] = [];
  let cur = '';
  const cs = [...s];
  cs.forEach((c, i) => {
    cur += c;
    const n = cs[i + 1];
    if (n === undefined || /[、。」』）)！？!?・〜]/.test(n)) return;
    const fr = /分の$/.test(cur) && /[0-9０-９]/.test(n);
    if (/[、。！？!?・]/.test(c) || c === 'を' || (/[にではがのともへるくすたて]/.test(c) && KANJI.test(n) && !fr)) {
      out.push(cur);
      cur = '';
    }
  });
  if (cur) out.push(cur);
  return out;
}
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** 折り返してよい所だけで折り返す HTML（.w は kit.css） */
export const phraseHTML = (s: string): string =>
  phrases(s)
    .map((p) => `<span class="w">${esc(p)}</span>`)
    .join('');

/* ---- 説明の文 ---- */

/** 切らずに置く長さ（全角の字で数えて）。いちばんせまい所（幅 320 の画面の、えらぶ欄）でも、はみ出さない長さ */
const LONG = 9;
const size = (s: string): number => [...s].reduce((n, c) => n + (c < '\u0250' ? 0.6 : 1), 0);

/** 長い文節を、空きのあとと、ひらがなから漢字・カタカナ・数に変わる所で、もう1段こまかく切る（「お金」の「お」のあとでは切らない） */
/** 数や記号のあとの空きで、切らないことば（単位・助詞・「さん」） */
const STAY = /^(?:さん|くん|[がをにのとはもへで]|から|より|まで|だけ|ずつ|以上|以下|未満|cm|mm|km|kg|m[Lm²³ ]|[°％%℃円人個本枚冊回倍点分秒時歳才年日番段台組度割つ])/;
function finer(p: string): string[] {
  const out: string[] = [];
  let cur = '';
  const cs = [...p];
  cs.forEach((c, i) => {
    cur += c;
    const n = cs[i + 1];
    const stay = c === ' ' && /[A-Za-z0-9ℓ′°²³何]/.test(cs[i - 1] ?? '') && STAY.test(cs.slice(i + 1, i + 4).join(''));
    if (n && ((c === ' ' && !stay) || (/[ぁ-ん]/.test(c) && KANJI.test(n) && cur.trim().length > 1))) {
      out.push(cur);
      cur = '';
    }
  });
  if (cur) out.push(cur);
  return out;
}
/** ひらがながつづく文節を、よく出ることばの頭で切る。ブラウザの辞書は、ひらがなだけのところをよくまちがえるので（「か／かって」など）、先にこちらで切る */
const HEAD =
  /^(?:かか[っるりら]|かけ|なお|つけ|つな|つく|くら|なら[べばな]|まと|わけ|わる|わり|わっ|わろ|わら|たす|たし|たせ|たそ|ひく|ひい|ひけ|ひこ|はず|そろ|いくつ|いち|どち|どの|どう|どれ|どこ|なる|なっ|なら|する|して|しな|した|しよ|すれ|でき|ある|あっ|あわ|えら|ぶつ|しば|やろ|よさ|さが|もど|もと|とら|とる|とっ|ふえ|へる|のこ|はい|はな|はさ|おき|おく|きめ|みる|いる|いえ|いう|いっ|ちが|まち|かぞ|かん|くり|くっ|くく|ぜん|ぴっ|すべ|ほか|べつ|しま[うっい]|のば|ずれ|ちょ|そう|その|この|あと|ふく)/;
const BEFORE_HEAD = /(?:[をにでがはもとへてばりく、]|ずつ)$/;
/** 「前が BEFORE_HEAD で、後ろが HEAD」の所で切る。
 *  正規表現の後読み (?<=…) を使えば1つで書けるが、iOS 16.3 までの Safari では、それが1つでもあると、ページ全体が動かなくなる */
function cutHeads(p: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (let i = 1; i < p.length; i++)
    if (BEFORE_HEAD.test(p.slice(Math.max(0, i - 2), i)) && HEAD.test(p.slice(i, i + 4))) {
      out.push(p.slice(from, i));
      from = i;
    }
  out.push(p.slice(from));
  return out;
}
const heads = (p: string): string[] => {
  const out: string[] = [];
  for (const c of cutHeads(p)) {
    /* 前が短すぎるとき（「に」だけなど）は、つなげておく */
    if (out.length && out[out.length - 1].trim().length < 3) out[out.length - 1] += c;
    else out.push(c);
  }
  return out;
};
let dict: Intl.Segmenter | null | undefined;
/** 前のことばから、はなさない書き出し（「くらべ／られる」「まちがえ／やすい」とならないように） */
const TAIL = /^(られ|れる|やす[いくか]|にく[いく]|なお[すしせ]|かえ[るてし]|はじめ[るて]|わすれ|どうし|けれど|だから|なので|ながら|そう|おし|かって|した|しな|して|か$)/;
/** それでも長いものは、ブラウザがもっている辞書で、ことばに分ける。短い助詞や「。」は、前のことばにつける */
function byDict(p: string): string[] {
  if (dict === undefined) dict = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
  if (!dict) return [p];
  const out: string[] = [];
  for (const { segment: w } of dict.segment(p)) {
    const last = out[out.length - 1];
    if (last && (/^[ぁ-ん]{1,2}$|^[、。，．」』）！？…\s]/.test(w) || /(^|[「『（(]).?$/.test(last) || TAIL.test(w) || last.length + w.length < 5)) out[out.length - 1] += w;
    else out.push(w);
  }
  return out;
}
/* 文字参照（&lt; など）の途中で切らないように、切る間だけ、1字の印に変えておく */
const REFS = ['&lt;', '&gt;', '&amp;', '&quot;'];
const mark = (s: string): string => s.replace(/&(?:lt|gt|amp|quot);/g, (e) => String.fromCharCode(0xe000 + REFS.indexOf(e)));
const unmark = (s: string): string => s.replace(/[\ue000-\ue003]/g, (c) => REFS[c.charCodeAt(0) - 0xe000]);

/** ただの文字で書いた式（「a² − 3a」「x = 3」。目的の文など）。前後の記号の空きもふくめて、ひとつづきで取る */
const PLAIN = /[A-Za-z0-9²³√π().,/′°−](?:[A-Za-z0-9²³√π().,/′° −+×÷=±]*[A-Za-z0-9²³√π()′°])?/g;
/** 短い式は、とちゅうで行を変えない（空きを、折り返さない空きに変える）。長い式は「=」の前だけで変える */
const keepMath = (s: string): string =>
  s.replace(PLAIN, (m) =>
    m
      .split(/ (?==)/)
      .reduce<string[]>((o, p) => (o.length && size(`${o[o.length - 1]} ${p}`) <= LONG ? [...o.slice(0, -1), `${o[o.length - 1]} ${p}`] : [...o, p]), [])
      /* 長い式でも、かっこの中では切らない */
      .map((p) => (size(p) <= LONG ? p.replace(/ /g, '\u00a0') : p.replace(/\([^()]*\)/g, (q) => q.replace(/ /g, '\u00a0'))))
      .join(' '),
  );
/** 文（タグの無い HTML）を、文節の切れ目だけで折り返すようにする（.nw は kit.css） */
export function wrapText(h: string): string {
  const cut = phrases(mark(keepMath(h)))
    .flatMap((p) => (size(p) <= LONG ? [p] : finer(p)))
    .flatMap((p) => (size(p) <= LONG ? [p] : heads(p)))
    .flatMap((p) => (size(p) <= LONG ? [p] : byDict(p)));
  return cut
    .map((c) => {
      /* 空きは、外に出す（中に入れると、空きの所でも折り返せなくなり、次の文節とつながって、はみ出す） */
      const w = c.trim();
      const s = unmark(w);
      return w.length > 1 && size(w) <= LONG + 1 ? c.replace(w, () => `<span class="nw">${s}</span>`) : unmark(c);
    })
    .join('');
}
/** 説明の文の HTML の、式と、もう折り返さないと決めてある所（.im .nw）いがいを、文節の切れ目だけで折り返すようにする */
export function wrapHTML(html: string): string {
  const stack: boolean[] = [];
  let shut = 0,
    after = false;
  return html.replace(/<[^>]+>|[^<]+/g, (t) => {
    if (t[0] !== '<') {
      const glue = after && /^[ぁ-んー]/.test(t) && phrases(t)[0].length <= 5;
      after = false;
      /* 「**表**を」の「を」だけが、行の頭に来ないように（U+2060 は、見えない「ここで切らない」の印） */
      return shut ? t : (glue ? '\u2060' : '') + wrapText(t);
    }
    if (t.startsWith('</')) {
      /* 式のあとの「は」などは、もう式といっしょになっている（m.ts の GLUE）。ここで見るのは、太字と色ペンのあとだけ */
      after = !stack.pop();
      if (!after) shut--;
    } else {
      after = false;
      if (!/^<(br|wbr|img)\b/.test(t)) {
        const on = /class="(im|nw)\b/.test(t);
        stack.push(on);
        if (on) shut++;
      }
    }
    return t;
  });
}
