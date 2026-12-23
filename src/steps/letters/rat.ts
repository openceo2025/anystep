/* 有理数の計算（共通の部品）を、この単元の中で1か所からよぶための入口 */
export { Q, Q0, Q1, gcd, qFromStr as qFrom, qadd, qdecPlaces, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
export { qpow } from '../../math/ast.ts';
