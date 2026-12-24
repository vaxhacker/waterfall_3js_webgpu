import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { defaults } from './src/sim/settings'
      export { designSurface } from './src/sim/designer-flow'
      export { CameraRig } from './src/sim/camera'
      export { inPicture } from './src/sim/scene-crop'
      export { lipLine, placeOnLip, pushWidth, surgeCrop } from './src/sim/surge-view'
      export { fallsLook } from './src/sim/real-falls'
      export { realFallsBank } from './src/ui/real-falls'
      export { surgeStop } from './src/ui/surge-start'
      export { word, wordWidth } from './src/ui/stacks-letters'
      export { otherLocations } from './src/ui/setting-locations'
      export { settingPlace } from './src/ui/setting-place'
      export { findApps } from './src/ui/app-directory'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'dataurl' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const tall = { ...m.defaults, freeze: 0, liquid: 'Water', look: 'Ultra photorealistic', region: 'Cedar ravine', ...m.realFallsBank.recipes['Tall and heavy'] }

test('one step brings the surges, whatever keeps them away', () => {
  assert.equal(m.surgeStop(tall), undefined)
  const scenes = {
    plain: { ...tall, realSurges: 0, realHeight: m.defaults.realHeight, realLight: 0, realCoarsen: 0, realGaps: 0, realClumps: 0 },
    'too small': { ...tall, realHeight: m.defaults.realHeight },
    frozen: { ...tall, freeze: 100 },
    drawn: { ...tall, look: 'Comic ink' },
    dry: { ...tall, flow: 0 },
    'dry behind the gate': { ...tall, worksEnabled: true, worksGate: 0, flow: 0 },
    reversed: { ...tall, fallDirection: -1 },
    lava: { ...tall, liquid: 'Magma' },
    roof: { ...tall, region: 'Power station' },
  }
  const said = new Set()
  for (const [name, s] of Object.entries(scenes)) {
    const stop = m.surgeStop(s)
    assert.ok(stop, name)
    assert.ok(stop.text.length < 44 && stop.label.length < 28, `${name} is said briefly`)
    said.add(stop.text)
    const fixed = { ...s, ...stop.patch }
    assert.equal(m.surgeStop(fixed), undefined, name)
    assert.equal(m.fallsLook(fixed), 'Surge', name)
  }
  assert.ok(said.size >= 8, 'each says what it is')
})

test('a scene without the look gets the whole preset, and one with it keeps its own', () => {
  const recipe = m.realFallsBank.recipes['Tall and heavy']
  assert.deepEqual(m.surgeStop({ ...m.defaults, look: tall.look, region: tall.region }).patch, recipe)
  assert.deepEqual(m.surgeStop({ ...tall, realHeight: 140, realSurges: 0 }).patch, { realSurges: 1 })
  // A small fall with a look of its own only grows.
  const own = { ...m.defaults, look: tall.look, region: tall.region, realHeight: 8, realLight: .5, realSurges: .3 }
  assert.deepEqual(m.surgeStop(own).patch, { realHeight: 60 })
  assert.deepEqual(m.surgeStop({ ...own, realSurges: 0 }).patch, { realHeight: 60, realSurges: 1 })
  // A frozen drawing of a small fall needs two steps, and says so one by one.
  assert.deepEqual(m.surgeStop({ ...tall, freeze: 100 }).patch, { freeze: 0 })
})

test('what an LFO moves is not called stuck', () => {
  const quiet = { ...tall, realSurges: 0 }
  assert.ok(m.surgeStop(quiet, quiet))
  assert.equal(m.surgeStop({ ...quiet, routes: { realSurges: 1 } }, { ...quiet, realSurges: .6 }), undefined)
  assert.equal(m.surgeStop({ ...tall, routes: { flow: 1 } }, { ...tall, flow: 0 }), undefined, 'the flow swings through nothing')
  const dry = { ...tall, flow: 0, routes: { flow: 1 } }
  assert.ok(m.surgeStop(dry, dry).patch.flow > 0, 'and starts from nothing')
})

const glass = { width: 576, height: 560 }, free = { width: 512, height: 420 }
function view(s) {
  const rig = new m.CameraRig()
  rig.frame(s)
  rig.update(16 / 9, 43, 0, s)
  rig.camera.updateMatrixWorld()
  const crop = m.surgeCrop(rig.camera, glass, free)
  return { camera: rig.camera, crop, line: m.lipLine(rig.camera, crop, glass, free, s) }
}

test('the lip stands near the top of the free face and the landing at its foot', () => {
  const { camera, crop, line } = view(tall)
  const { x, y } = line(0)
  assert.ok(Math.abs(x - free.width / 2) < 24, `lip in the middle, at ${x}`)
  assert.ok(y > 34 && y < 90, `lip near the top, at ${y}`)
  const foot = m.inPicture(camera, -.72, 0, -2.9)
  const at = ((foot.y - crop.y) / crop.height + .5) * glass.height
  assert.ok(at > free.height * .85 && at < glass.height, `landing at ${at}`)
})

test('a tap finds the place under it, and the marker is as wide as the push', () => {
  const { line } = view(tall)
  for (const across of [-1, -.5, 0, .32, 1]) assert.ok(Math.abs(m.placeOnLip(line, line(across).x) - across) < .021, String(across))
  assert.equal(m.placeOnLip(line, -900), -1)
  assert.equal(m.placeOnLip(line, 9000), 1)
  const wide = size => line(m.pushWidth(tall, size)).x - line(-m.pushWidth(tall, size)).x
  assert.ok(wide(1) > 40)
  assert.ok(wide(2) > 1.7 * wide(1), 'twice the size is about twice as wide')
  // The same push covers less of a wider lip.
  assert.ok(m.pushWidth({ ...tall, lip: 1.6 }, 1) < m.pushWidth({ ...tall, lip: .8 }, 1))
})

test('the marker stays on a narrow lip and on a small face', () => {
  const rig = new m.CameraRig()
  rig.frame(tall)
  rig.update(16 / 9, 43, 0, tall)
  rig.camera.updateMatrixWorld()
  const small = { width: 200, height: 190 }, room = { width: 140, height: 150 }
  const crop = m.surgeCrop(rig.camera, small, room)
  for (const [s, face, area, part] of [[tall, small, room, crop], [{ ...tall, lip: .2 }, glass, free, view(tall).crop]]) {
    const line = m.lipLine(rig.camera, part, face, area, s)
    const left = m.inPicture(rig.camera, -.72 - 1.7 * s.lip, 6.48, -3.26)
    const at = ((left.x - part.x) / part.width + .5) * face.width
    assert.ok(Math.abs(line(-1).x - at) < 6, `${line(-1).x} beside ${at}`)
    assert.ok(line(1).x - line(-1).x < 110)
  }
})

test('a camera that looks away still leaves a place to tap', () => {
  const rig = new m.CameraRig()
  rig.camera.position.set(0, 3, 9)
  rig.camera.lookAt(0, 3, 90)
  rig.camera.updateMatrixWorld()
  const line = m.lipLine(rig.camera, { x: .5, y: .5, width: 1, height: 1 }, glass, free, tall)
  assert.ok(line(-1).x > 0 && line(1).x < free.width)
  assert.equal(line(-1).y, line(1).y)
  assert.ok(Math.abs(m.placeOnLip(line, line(.4).x) - .4) < .011)
})

test('a curved brink bends the marker the way it bends the water', () => {
  const s = { ...tall, waterfallShape: 'Horseshoe', fallStrength: 100 }
  const straight = view(tall).line, bent = view(s).line
  assert.notEqual(bent(.9).x - bent(0).x, straight(.9).x - straight(0).x)
  assert.ok(m.designSurface(s, 1))
})

test('the letters stay inside their line', () => {
  assert.equal(m.wordWidth, 495)
  assert.equal(m.word.match(/M/g).length, 6)
  assert.doesNotMatch(m.word, /NaN|undefined/)
})

test('search and jumps find the app', () => {
  for (const key of ['realSurges', 'surgeSize', 'surgeRate', 'realHeight']) {
    assert.ok(m.otherLocations[key].includes('Apps › Stacks'), key)
    assert.equal(m.settingPlace(key).app, 'stacks', key)
  }
  for (const words of ['stacks', 'surges', 'skogafoss']) assert.ok(JSON.stringify(m.findApps(words)).includes('"stacks"'), words)
})
