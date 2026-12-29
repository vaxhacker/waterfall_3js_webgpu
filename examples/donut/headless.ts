// A second consumer of the public package. No DOM, Studio or graphics device.
import { opening } from '@waterfallsim/donut/scene'
import { calculate } from '@waterfallsim/donut/calculator'
import { calculus } from '@waterfallsim/donut/calculus'
import { gridSurvey } from '@waterfallsim/donut/research'
import { SweepClock } from '@waterfallsim/sdk/sweep'
import { measureCurve } from '@waterfallsim/sdk/geometry'
import { startMix, mixScene } from '@waterfallsim/donut/morph'
import { ruler } from '@waterfallsim/donut/survey'

const scene = opening()
const sum = calculate('2*cis(90)+cis(270)', scene)
const line = calculus(scene)
const study = gridSurvey()
if (sum.x !== 0 || sum.y !== 1 || Math.abs(line.area - 840 / Math.PI) > 1e-5 ||
    !study.worse || study.mismatch > 1e-9) throw Error('Unexpected numerical result')
console.log('Signed area', line.area, '· grids tested', study.rows.length, '· increased error', study.worse)

const mix = startMix(scene)
const clock = new SweepClock(mix,mix.seconds,0)
const position = clock.advance(mix.seconds/2)
const field = mixScene(scene,{...mix,position})
const lens = ruler(field)
const circle = measureCurve(t => [Math.cos(t*2*Math.PI),Math.sin(t*2*Math.PI),0])
if (position !== .5 || !(lens.length >= lens.chord) || Math.abs(circle.length-2*Math.PI) > .0001)
  throw Error('Unexpected sweep or geometry result')
console.log('A/B',position,'· path',lens.length,'· chord',lens.chord)
