/* 式の部品（src/math/m.ts）：記法の読みとり・ただの文字・幅・id のつなぎ方 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leafIds, linkM, mHTML, mWidth, mx, plain, resetMIds, rich, richText } from '../src/math/m.ts';

test('記法：ただの文字にしたときの形', () => {
  const cases: [string, string][] = [
    ['2x+3', '2x + 3'],
    ['-3x', '−3x'],
    ['(-3)+(+5)', '(−3) + (+5)'],
    ['3×(-2)', '3 × (−2)'],
    ['[1/3]', '1/3'],
    ['[2x+1/3]', '(2x + 1)/3'],
    ['x^2-5x+6=0', 'x² − 5x + 6 = 0'],
    ['x^{10}', 'x¹⁰'],
    ['2√3', '2√3'],
    ['√{a+b}', '√(a + b)'],
    ['△ABC≡△DEF', '△ABC ≡ △DEF'],
    ['∠AOB=60°', '∠AOB = 60°'],
    ['AB//CD', 'AB // CD'],
    ['12:x=3:4', '12 : x = 3 : 4'],
    ["5'cm'", '5cm'],
    ['&x{2x}&c{+3}=&c{7}', '2x + 3 = 7'],
    ['&x{-2x}&c{-3}', '−2x − 3'],
    ['\\S=[1/2]ah', 'S = 1/2ah'],
    ['#a{x}+#b{y}', 'x + y'],
    ['個数は3個', '個数は3個'],
    ['|-3|=3', '|−3| = 3'],
    ['\\{5-(2-3)\\}×2', '{5 − (2 − 3)} × 2'],
    ['⌒{AB}', '弧AB'],
  ];
  for (const [src, want] of cases) assert.equal(plain(src), want, src);
});

test('記法：まちがいは例外になる', () => {
  for (const s of ['[1/2', '(1+2', '√', '#q{x}', '@{x}', 'x^', '&w{3}', '~x']) assert.throws(() => mx(s), (e) => e instanceof Error, s);
});

test('HTML：マイナスは U+2212、< や & はそのまま入らない', () => {
  const h = mHTML(mx('-3<x-1'));
  assert.ok(h.includes('−'));
  assert.ok(h.includes('&lt;'));
  assert.ok(!/>-/.test(h));
});

test('幅の見積もり：長い式ほど広い', () => {
  assert.ok(mWidth(mx('x')) < mWidth(mx('2x')));
  assert.ok(mWidth(mx('2x')) < mWidth(mx('2x+3')));
  assert.ok(mWidth(mx('[1/2]')) < mWidth(mx('1+2')));
});

test('id のつなぎ：変わらない部品は同じ id、計算でできた所は「まとまる」', () => {
  resetMIds();
  const a = mx('8-14'),
    b = mx('-6');
  linkM(null, [a]);
  const m = linkM([a], [b]);
  const ids = leafIds([a]);
  /* 「−」は同じ部品としてつながり、14 が 6 になる */
  assert.equal(leafIds([b])[0], ids[1]);
  assert.deepEqual(Object.values(m), [[ids[2]]]);

  const c = mx('4-4×3'),
    d = mx('4-12');
  linkM(null, [c]);
  const m2 = linkM([c], [d]);
  assert.equal(leafIds([d])[0], leafIds([c])[0]);
  assert.deepEqual(m2[leafIds([d])[2]], leafIds([c]).slice(2));
});

test('id のつなぎ：書いた人の id はそのまま、同じ行で2回使うと例外', () => {
  const a = mx('@a{3x}+@b{5}');
  linkM(null, [a]);
  assert.ok(leafIds([a]).includes('b'));
  assert.throws(() => linkM(null, [mx('@a{3}+@a{5}')]));
});

test('文章の記法', () => {
  assert.equal(richText('$x^2$ を **計算** する\n#a{青}'), 'x² を 計算 する 青');
  assert.equal(richText(rich('**だいじ** <b>')), '<b><span class="nw">だいじ</span></b> <span class="nw">&lt;b&gt;</span>');
  /* 文節の途中では、折り返さない。文の字は変えない */
  const cut = (s: string): string[] => rich(s).replace(/<\/?b>/g, '').split(/<span class="nw">|<\/span>/).filter(Boolean);
  assert.deepEqual(cut('もし全部えんぴつなら、900円'), ['もし', '全部えんぴつなら、', '900円']);
  assert.deepEqual(cut('弟は 65 m 先にいる'), ['弟は', ' ', '65\u00a0m', ' ', '先にいる']);
  assert.deepEqual(cut('**表**をつくる'), ['表\u2060を', 'つくる']);
  assert.deepEqual(cut('a<b のとき'), ['a&lt;b のとき']);
  assert.throws(() => rich('$x'));
});
