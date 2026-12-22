/* 入力エディタ（editor.ts）が、旧版のエディタと同じように動くかを確かめる。
 * 種を決めたランダムなキー操作を両方に入れて、1操作ごとに、中身・カーソルの位置・描いた HTML を比べる。
 * あわせて、保存してあった下書きの確かめ（sanitizeNodes）も見る。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createEditor,
  edBack,
  edIndex,
  edInsert,
  edMove,
  edPositions,
  edRenderSides,
  sanitizeNodes,
  type Editor,
} from '../src/core/editor.ts';
import type { EdNode } from '../src/steps/equation/parse.ts';
import { J, chars, frac, loadLegacy, makeRng, type Legacy } from './helpers.ts';

const KEYS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', '+', '-', '*', '/', '.', 'frac', 'paren'];

/** 旧版の edRender から、画面にさわる所をのぞいたもの（左辺・右辺の HTML と、いまの辺） */
function legacyView(lg: Legacy): { L: string; R: string; on: 'L' | 'R' } {
  const ED = lg.ED;
  ED.lists = [];
  const html = { L: '', R: '' };
  for (const s of ['L', 'R'] as const) {
    const arr = ED[s];
    let h = lg.edRenderList(arr);
    if (!arr.length && ED.cur.arr !== arr) h = '<span class="ph"></span>';
    html[s] = h;
  }
  return { ...html, on: lg.edSideOf(ED.cur.arr) };
}

function compare(lg: Legacy, ed: Editor, tag: string): void {
  const ED = lg.ED;
  assert.deepStrictEqual(J({ L: ed.L, R: ed.R }), J({ L: ED.L, R: ED.R }), `${tag} 中身`);
  assert.equal(edIndex(ed, edPositions(ed)), lg.edIndex(lg.edPositions()), `${tag} カーソル`);
  assert.deepStrictEqual(noSlot(edRenderSides(ed)), noSlot(legacyView(lg)), `${tag} 描画`);
  /* 分数の上と下の番号（data-slot）は、旧版にまちがいがあった（分子の中に分数があると、分母の番号がずれる）ので比べない。
   * かわりに、画面のとおりの順にならんだ番号が、ちょうど列の数だけあるかを見る */
  const v = edRenderSides(ed);
  const slots = [...(v.L + v.R).matchAll(/data-slot="(\d+)"/g)].map((m) => Number(m[1]));
  const inner = ed.lists.filter((l) => l !== ed.L && l !== ed.R);
  assert.deepStrictEqual(
    slots.map((i) => ed.lists[i]),
    inner,
    `${tag} 分数の番号`,
  );
}
const noSlot = <T extends { L: string; R: string }>(v: T): T => ({ ...v, L: v.L.replace(/ data-slot="\d+"/g, ''), R: v.R.replace(/ data-slot="\d+"/g, '') });

test('入力エディタ：ランダムなキー操作（3,000通り×30回）で、旧版と同じ中身・カーソル・描画になる', () => {
  const lg = loadLegacy(Math.random);
  const rng = makeRng(11);
  const ri = (n: number): number => Math.floor(rng() * n);
  for (let trial = 0; trial < 3000; trial++) {
    const ED = lg.ED;
    ED.L = [];
    ED.R = [];
    ED.cur = { arr: ED.L, pos: 0 };
    ED.lists = [];
    const ed = createEditor();
    const ops: string[] = [];
    for (let step = 0; step < 30; step++) {
      const r = ri(20);
      if (r < 12) {
        const k = KEYS[ri(KEYS.length)];
        ops.push(k);
        lg.edInsert(k);
        edInsert(ed, k);
      } else if (r < 15) {
        ops.push('del');
        lg.edBack();
        edBack(ed);
      } else if (r < 17) {
        const dir = rng() < 0.5 ? -1 : 1;
        ops.push(dir < 0 ? '←' : '→');
        lg.edMove(dir);
        edMove(ed, dir);
      } else if (r < 19) {
        /* 式のどこかをタップした（カーソルがその場所へとぶ） */
        const pa = lg.edPositions(),
          pb = edPositions(ed);
        assert.equal(pb.length, pa.length, `trial=${trial} 止まれる場所の数`);
        const k = ri(pa.length);
        ops.push('tap' + k);
        ED.cur = pa[k];
        ed.cur = pb[k];
      } else {
        /* キーボードの「=」：右辺の最後へ */
        ops.push('=');
        ED.cur = { arr: ED.R, pos: ED.R.length };
        ed.cur = { arr: ed.R, pos: ed.R.length };
      }
      compare(lg, ed, `trial=${trial} [${ops.join(' ')}]`);
    }
  }
});

test('下書きの確かめ：正しいノード列はそのまま通し、おかしなものは null にする', () => {
  const ok: EdNode[] = [...chars('2(x+3)-0.5'), frac('x+1', '4'), frac([frac('1', '2')], '3')];
  assert.deepStrictEqual(sanitizeNodes(J(ok)), ok);
  assert.deepStrictEqual(sanitizeNodes([]), []);
  /* よけいなキーは落とす */
  assert.deepStrictEqual(sanitizeNodes([{ t: 'c', v: '1', evil: '<img>' }]), [{ t: 'c', v: '1' }]);

  const bad: unknown[] = [
    null,
    'x+1',
    { L: [] },
    [null],
    [{ t: 'c', v: '<' }],
    [{ t: 'c', v: '<b>1</b>' }],
    [{ t: 'c', v: 'xx' }],
    [{ t: 'c', v: '=' }],
    [{ t: 'c', v: 3 }],
    [{ t: 'f', n: [] }],
    [{ t: 'f', n: 'x', d: [] }],
    [{ t: 'g', v: '1' }],
  ];
  for (const b of bad) assert.equal(sanitizeNodes(b), null, JSON.stringify(b));

  /* 長すぎる（201 ノード）、深すぎる（分数の入れ子が 9 段） */
  assert.equal(sanitizeNodes(chars('1'.repeat(201))), null);
  assert.notEqual(sanitizeNodes(chars('1'.repeat(200))), null);
  let deep: EdNode[] = chars('1');
  for (let i = 0; i < 9; i++) deep = [frac(deep, '2')];
  assert.equal(sanitizeNodes(J(deep)), null);
  let ok8: EdNode[] = chars('1');
  for (let i = 0; i < 8; i++) ok8 = [frac(ok8, '2')];
  assert.notEqual(sanitizeNodes(J(ok8)), null);
});
