// A second consumer of the public package. No DOM, Studio or graphics device.
import { browsePresets, surfaceLibrary } from '@waterfallsim/donut/gallery'
import { opening, presetScene } from '@waterfallsim/donut/scene'
import { calculate } from '@waterfallsim/donut/calculator'
import { calculus } from '@waterfallsim/donut/calculus'
import { gridSurvey } from '@waterfallsim/donut/research'
import { SweepClock } from '@waterfallsim/sdk/sweep'
import { measureCurve } from '@waterfallsim/sdk/geometry'
import { capture, startMix, mixScene, shapeStudy } from '@waterfallsim/donut/morph'
import { dropPin } from '@waterfallsim/donut/math/pins'
import { measurePins, ruler } from '@waterfallsim/donut/survey'

const scene = opening()
const sum = calculate('2*cis(90)+cis(270)', scene)
const line = calculus(scene)
const study = gridSurvey()
if (
  sum.x !== 0 ||
  sum.y !== 1 ||
  Math.abs(line.area - 840 / Math.PI) > 1e-5 ||
  !study.worse ||
  study.mismatch > 1e-9
)
  throw Error('Unexpected numerical result')
console.log('Signed area', line.area, '· grids tested', study.rows.length, '· increased error', study.worse)

const mix = startMix(scene)
const clock = new SweepClock(mix, mix.seconds, 0)
const position = clock.advance(mix.seconds / 2)
const field = mixScene(scene, { ...mix, position })
const lens = ruler(field)
const circle = measureCurve(t => [Math.cos(t * 2 * Math.PI), Math.sin(t * 2 * Math.PI), 0])
if (position !== 0.5 || !(lens.length >= lens.chord) || Math.abs(circle.length - 2 * Math.PI) > 0.0001)
  throw Error('Unexpected sweep or geometry result')
console.log('A/B', position, '· path', lens.length, '· chord', lens.chord)

// Analytic check from "A/B surface geometry". The outer rim remains fixed.
// Opposite points on the inner rim are separated by the narrowing diameter.
const pinch = shapeStudy(mix, 0)
const mid = mixScene(scene, pinch)
const hole = ruler({ ...mid, probe: { u: 0, v: 180 }, probe2: { u: 180, v: 180 } })
if (Math.abs(hole.chord - 0.58) > 1e-10 || Math.abs(hole.length - 0.29 * Math.PI) > 2e-6)
  throw Error('Unexpected halfway torus')
console.log('Halfway hole · diameter', hole.chord, '· semicircle', hole.length)

// A memory-backed preset bank uses the same validations as browser storage.
const files = new Map<string, string>()
const bank = surfaceLibrary(() => ({
  getItem: key => files.get(key) ?? null,
  setItem: (key, data) => {
    files.set(key, data)
  },
}))
const half = browsePresets({ kind: 'lists', query: 'mobius' })[0]!.items[0]!
bank.save('Half turn', capture(presetScene(scene, half)))
if (bank.list()[0]?.data.shapeId !== 'mobius' || browsePresets().flatMap(g => g.items).length !== 108)
  throw Error('Unexpected preset bank')
console.log('Preset groups', browsePresets().length, '· saved', bank.list()[0]!.name)

const red = { ...scene, ...dropPin(scene, { u: 0, v: 0 }, '#ff665e', 'Start') }
const pair = { ...red, ...dropPin(red, { u: 90, v: 0 }, '#54baff', 'East') }
const route = measurePins(pair)
if (Math.abs(route.length - (1.42 * Math.PI) / 2) > 1e-6) throw Error('Unexpected quarter turn')
console.log('Quarter turn between pins', route.length, '· chord', route.chordSum)
