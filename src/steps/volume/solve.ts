/* 問題の型から、その解き方をえらぶ。解き方の中身は s〜.ts に分けてある。 */
import { Fm, steps, type Builder, type P } from './base.ts';
import { solveBack, solveBackp, solveBackr, solveProj, solveRatio } from './sback.ts';
import { solveBall, solveFit } from './sball.ts';
import { solveComb, solveFrus, solveRev } from './scomp.ts';
import { solveArea, solveCone, solveFan, solveFan2, solvePyr, type Out } from './scone.ts';
import { solveCut, solveFold, solveOcta, solveSlant, solveWedge } from './scut.ts';
import { solveHouse } from './shouse.ts';
import { solvePie } from './spie.ts';
import { solveCyl, solvePrism } from './sprism.ts';
import { solveFill, solveJoin, solvePour, solveRoll, solveSink, solveTilt, solveWater } from './swater.ts';
import type { KitSolution } from '../../kit/theme.ts';

/** 途中式を b に書きながら解いて、答えとたしかめを返す */
export function solveOf(b: Builder, p: P, f: Fm): Out {
  switch (p.k) {
    case 'box':
    case 'tri':
    case 'trap':
    case 'quad':
    case 'ell':
    case 'stair':
      return solvePrism(b, p, f);
    case 'cyl':
      return solveCyl(b, p, f);
    case 'pie':
      return solvePie(b, p, f);
    case 'area':
      return solveArea(b, p, f);
    case 'pyr':
    case 'tpyr':
      return solvePyr(b, p, f);
    case 'cone':
      return solveCone(b, p, f);
    case 'fan':
      return solveFan(b, p, f);
    case 'fan2':
      return solveFan2(b, p, f);
    case 'ball':
      return solveBall(b, p, f);
    case 'fit':
      return solveFit(b, p, f);
    case 'ratio':
      return solveRatio(b, p, f);
    case 'proj':
      return solveProj(b, p, f);
    case 'rev':
      return solveRev(b, p, f);
    case 'comb':
      return solveComb(b, p, f);
    case 'house':
      return solveHouse(b, p, f);
    case 'frus':
      return solveFrus(b, p, f);
    case 'cut':
      return solveCut(b, p, f);
    case 'wedge':
      return solveWedge(b, p, f);
    case 'slant':
      return solveSlant(b, p, f);
    case 'fold':
      return solveFold(b, p, f);
    case 'octa':
      return solveOcta(b, p, f);
    case 'back':
      return solveBack(b, p, f);
    case 'backr':
      return solveBackr(b, p, f);
    case 'backp':
      return solveBackp(b, p, f);
    case 'water':
      return solveWater(b, p, f);
    case 'tilt':
      return solveTilt(b, p, f);
    case 'pour':
      return solvePour(b, p, f);
    case 'sink':
      return solveSink(b, p, f);
    case 'fill':
      return solveFill(b, p, f);
    case 'roll':
      return solveRoll(b, p, f);
    case 'join':
      return solveJoin(b, p, f);
  }
}
export function solveP(p: P): KitSolution {
  const b = steps();
  return b.done(solveOf(b, p, new Fm(p.dec)));
}
