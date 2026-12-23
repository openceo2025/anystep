/* 固定した共有リンクの表（tests/data/frozen-kinds.json）と、「同じ問題かどうか」をくらべるための形。
 * 表は scripts/freeze.ts が作り、tests/theme-kit.ts の checkTheme が、単元ごとに確かめる。 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Theme } from '../src/kit/theme.ts';
import type { Vals } from '../src/kit/vals.ts';

/** 単元 → コード → 問題の芯 */
export type Frozen = Record<string, Record<string, string>>;
export const FROZEN_FILE = join(import.meta.dirname, 'data', 'frozen-kinds.json');
export const FROZEN: Frozen = existsSync(FROZEN_FILE) ? (JSON.parse(readFileSync(FROZEN_FILE, 'utf8')) as Frozen) : {};

/** 問題を1行で書いた文から、数と英字だけを順に取り出したもの。
 *  文の言いまわしを直しても変わらず、欄の順番が入れかわると変わる */
export function gist<P>(theme: Theme<P>, v: Vals): string {
  const t = theme.text(theme.read(v)).normalize('NFKC').replaceAll('−', '-');
  return (t.match(/-?\d+(?:\.\d+)?|[A-Za-zπ√]/g) ?? []).join(' ');
}
