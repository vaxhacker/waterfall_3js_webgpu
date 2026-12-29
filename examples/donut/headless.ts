// A second consumer of the public package. No DOM, Studio or graphics device.
import { opening } from '@waterfallsim/donut/scene'
import { calculate } from '@waterfallsim/donut/calculator'
import { calculus } from '@waterfallsim/donut/calculus'
import { gridSurvey } from '@waterfallsim/donut/research'

const scene = opening()
const sum = calculate('2*cis(90)+cis(270)', scene)
const line = calculus(scene)
const study = gridSurvey()
if (sum.x !== 0 || sum.y !== 1 || Math.abs(line.area - 840 / Math.PI) > 1e-5 ||
    !study.worse || study.mismatch > 1e-9) throw Error('Unexpected numerical result')
console.log('Signed area', line.area, '· grids tested', study.rows.length, '· increased error', study.worse)
