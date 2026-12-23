/* 問いの作り方を、この単元でそろえる。choose はいつも、値が正解と等しいまちがいを除くもの（chooseVal）を使う。 */
export { steps, tsu, why, type Builder, type Ng } from '../../kit/build.ts';
export { chooseVal as choose } from '../../kit/value.ts';
export { eq, say, ctr, calc, calc0, left, type Line } from '../../kit/line.ts';
export { rOpt, vals, type Vals } from '../../kit/vals.ts';
export { until, type Tools } from '../../kit/rng.ts';
export type { KitSolution, Quiz, Why, WhyBlock } from '../../kit/theme.ts';
