import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir:process.cwd(), contents:`
    export { SenseMotion } from './packages/waterfall-core/src/controls/sense-motion'
    export { ControlFrame } from './packages/waterfall-core/src/controls/control-frame'
    export { CameraRig } from './packages/waterfall-core/src/sim/camera'
    export { Flight, neutral } from './packages/waterfall-core/src/sim/pathfinder'
    export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
    export { defaults } from './packages/waterfall-core/src/sim/settings'
    export { sceneJSON, restoreScene } from './packages/waterfall-core/src/sim/config'` },
  platform:'node', bundle:true, format:'esm', write:false, target:'es2022',
  loader:{ '.bin':'empty', '.wgsl':'empty', '.webp':'empty' },
})
const { SenseMotion, ControlFrame, CameraRig, Flight, neutral, Simulation, defaults, sceneJSON, restoreScene } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const start = { t:0, x:0, y:6, z:10, yaw:0, pitch:0, roll:0, fov:55 }
function setup() {
  const camera = new CameraRig(), sim = new Simulation(), motion = new SenseMotion()
  const settings = { ...defaults, path:'Manual', intro:0, breath:0, smoothing:0, diveEnabled:false, hardFloor:false }
  const lab = { camera, sim, settings, glance:settings, cameraReady:true, releases:0, plays:[],
    releasePath() { this.releases++ }, invalidate() {}, onPlay(action) { this.plays.push(action) } }
  const options = { motion:true, sensitivity:100, bank:false, touch:'Camera', triggers:'Default' }
  const apply = (values, dt = .05) => motion.apply({
    pitch:0, yaw:0, roll:0, bank:0, left:0, right:0, ...values,
  }, options, dt, lab, !!lab.pilot)
  const update = () => camera.update(1, 55, 0, settings)
  update()
  return { lab, camera, sim, settings, motion, options, apply, update }
}

test('gyro aim turns the composed lens without orbit displacement and survives a scene save', () => {
  const { lab, camera, sim, settings, apply, update } = setup()
  const eye = camera.camera.position.clone(), old = sceneJSON(settings, camera, sim, 0)
  apply({ pitch:.2, roll:-.3, yaw:.5 })
  assert.equal(lab.releases, 0)
  apply({ pitch:30, roll:10, yaw:20 })
  update()
  assert.equal(lab.releases, 1)
  assert.ok(camera.lookYaw < 0 && camera.lookRoll < 0 && camera.lookPitch > 0)
  assert.ok(camera.camera.position.distanceTo(eye) < 1e-8)
  const aim = camera.camera.quaternion.clone(), saved = sceneJSON(settings, camera, sim, 0)
  const copy = camera.fork()
  assert.equal(copy.lookRoll, camera.lookRoll)
  restoreScene(old, camera, sim)
  assert.deepEqual([camera.lookYaw, camera.lookRoll], [0, 0])
  restoreScene(saved, camera, sim)
  update()
  assert.ok(aim.angleTo(camera.camera.quaternion) < 1e-6)
  const invalid = JSON.parse(saved)
  invalid.camera.lookRoll = 1e6
  assert.throws(() => restoreScene(JSON.stringify(invalid), camera, sim))
  assert.equal(camera.lookYaw, copy.lookYaw)
  camera.takeOver(start)
  assert.deepEqual([camera.lookPitch, camera.lookYaw, camera.lookRoll], [0, 0, 0])
})

test('camera gestures pan once per delta, pinch to zoom and never jump across finger IDs', () => {
  const { lab, camera, settings, apply, motion } = setup()
  const touch = { id:5, x:.5, y:.5 }, target = camera.target.clone(), radius = camera.radius
  apply({ touch })
  apply({ touch:{ ...touch, x:.65 } })
  camera.advance(.03, settings, new Set(), true)
  assert.ok(camera.target.x < target.x)
  const second = { id:6, x:.8, y:.5 }
  apply({ touch, second })
  apply({ touch, second:{ ...second, x:.9 } })
  camera.advance(.03, settings, new Set(), true)
  assert.ok(camera.radius < radius)
  apply({ touch })
  apply({ touch:second })
  motion.reset()
  apply({ touch })
  assert.equal(lab.releases, 2)
})

test('PATHFINDER records combined steering and bank, preserves replay and never starts a pour', () => {
  const { lab, sim, options, apply } = setup()
  options.bank = true
  options.triggers = 'Pour'
  const flight = new Flight({ ...start })
  lab.pilot = flight
  flight.record()
  flight.input.turn = .85
  apply({ pitch:20, yaw:35, bank:30, right:1 })
  assert.equal(flight.input.turn, 1)
  assert.equal(flight.input.bank, -1)
  flight.advance(.05)
  flight.stop()
  assert.ok(flight.track[1].roll < 0 && flight.track[1].pitch > 0 && flight.track[1].yaw < 0)
  assert.equal(sim.pourAt, null)
  flight.play()
  flight.input = neutral()
  apply({ pitch:30, bank:30 })
  assert.deepEqual(flight.input, neutral())
})

test('water gestures leave a trail with no repeated impacts at rest', () => {
  const { options, apply, sim } = setup()
  options.touch = 'Water'
  const touch = { id:1, x:.5, y:.7 }
  const hits = []
  sim.touchPool = (x, z) => { hits.push([x, z]); return true }
  apply({ touch })
  apply({ touch })
  apply({ touch:{ ...touch, x:.51 } })
  apply({ touch:{ ...touch, x:.65 } })
  assert.equal(hits.length, 2)
  assert.notDeepEqual(hits[0], hits[1])
})

test('trigger pressure changes the live nozzle only, waits for neutral and yields to a pointer', () => {
  const { lab, motion, options, settings, apply, sim } = setup()
  options.triggers = 'Pour'
  const frame = new ControlFrame()
  apply({ right:1 })
  assert.equal(sim.pourAt, null)
  apply({})
  apply({ right:.25 })
  assert.ok(sim.pourAt && sim.bodies.length)
  frame.update(motion.offsets)
  assert.ok(frame.sample(settings).discharge < settings.discharge)
  apply({ right:1 })
  frame.update(motion.offsets)
  assert.ok(frame.sample(settings).discharge > settings.discharge)
  assert.ok(frame.sample(settings).pourSpeed > settings.pourSpeed)
  assert.deepEqual(lab.plays, ['pour'])
  apply({})
  assert.equal(sim.pourAt, null)
  assert.equal(motion.offsets.size, 0)
  apply({ right:.5 })
  motion.reset()
  assert.equal(sim.pourAt, null)
  apply({})
  apply({ right:1 })
  const pointer = sim.pourAt.clone()
  sim.pourAt = pointer
  apply({ right:1 })
  motion.reset()
  assert.equal(sim.pourAt, pointer)
  assert.equal(motion.offsets.size, 0)
})
