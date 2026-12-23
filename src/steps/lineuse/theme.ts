import type { Theme } from '../../kit/theme.ts';
import { make } from './make.ts';
import { points } from './points.ts';
import type { Mod } from './core.ts';
import { capMod, feeMod, feeatMod, freeMod } from './fee.ts';
import { growMod, tabMod, twoMod } from './fit.ts';
import { dot2Mod, dotMod, dotrMod, dotxMod, dreadMod, ovlMod } from './dot.ts';
import { danMod, emptyMod, tankMod, wallMod } from './tank.ts';
import { busMod, chaseMod, gapMod, meetMod, readMod, restMod } from './speed.ts';

const MODS: Mod[] = [growMod, twoMod, tabMod, feeMod, feeatMod, freeMod, capMod, meetMod, chaseMod, readMod, restMod, busMod, gapMod, tankMod, emptyMod, wallMod, danMod, dotMod, dotrMod, dotxMod, dot2Mod, ovlMod, dreadMod];
export interface P {
  k: string;
  p: unknown;
}
const of = (k: string): Mod => MODS.find((m) => m.kind.k === k)!;
export const theme: Theme<P> = {
  id: 'lineuse',
  kinds: MODS.map((m) => m.kind),
  make,
  read: (v) => ({ k: v.k, p: of(v.k).read(v) }),
  text: ({ k, p }) => of(k).text(p),
  ask: ({ k, p }) => of(k).ask(p),
  start: ({ k, p }) => of(k).start(p),
  solve: ({ k, p }) => of(k).solve(p),
  points,
};
