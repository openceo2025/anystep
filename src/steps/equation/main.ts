/* 方程式STEP：起動。画面のわくはシェル（src/shell/）、方程式ならではの中身はステップ定義（ui/step.ts）にある */
import { startStep } from '../../shell/app.ts';
import { equationStep } from './ui/step.ts';

startStep(equationStep);
