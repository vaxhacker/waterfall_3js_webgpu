import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './src/sim/pathfinder'
    export { FlightTrials } from './src/achievements/flight'
    export { PilotControls } from './src/controls/pilot'
    export { CameraRig } from './src/sim/camera'
    export { defaults } from './src/sim/settings'` },
  platform: 'node', bundle: true, format: 'esm', write: false, target: 'es2022',
  loader: { '.bin': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { CameraRig, Flight, FlightTrials, pose, duration, defaults, validTrack, PilotControls } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const start = { t: 0, x: 0, y: 6, z: 10, yaw: 0, pitch: 0, roll: 0, fov: 55 }
test('replay follows each frame including holds, bank and lens despite sticks and terrain', () => {
  const f = new Flight({ ...start })
  f.record()
  const deltas = [.02, .1, .05, .04, .08]
  const frames = [{ ...start }]
  for (const [i, dt] of deltas.entries()) {
    const drive = [1, 0, 0, -1, 1][i]
    Object.assign(f.input, { drive, turn: drive, zoom: drive, bank: drive, lift: drive, tilt: drive })
    f.advance(dt)
    frames.push({ ...f.eye, t: f.time })
  }
  f.stop()
  assert.deepEqual(f.track, frames)
  assert.ok(validTrack(f.track))
  assert.ok(!validTrack([start, start]))
  assert.ok(!validTrack([{}, {}]))
  assert.deepEqual(pose(f.track, .09), { ...frames[1], t: .09 })
  f.play()
  for (const [i, dt] of [0, ...deltas].entries()) {
    f.advance(dt, { at: () => 20 })
    assert.deepEqual(f.eye, frames[i])
  }
  assert.ok(!f.playing)
  const rig = new CameraRig()
  rig.frame(defaults)
  const before = rig.target.clone()
  rig.update(1, 80, 0, defaults, undefined, undefined, f.eye)
  assert.equal(rig.camera.fov, frames.at(-1).fov)
  assert.equal(rig.camera.position.z, frames.at(-1).z)
  assert.deepEqual(before, rig.target)
})

test('both sticks and lift follow the original inputs even while the camera coasts', () => {
  const f = new Flight({ ...start })
  f.sticks = [.7, -.8, .1, -.2, .9]
  f.record()
  f.input.drive = .5
  f.advance(.05)
  f.sticks = [0,0,0,0,0]
  f.advance(.05)
  f.advance(.05)
  f.stop()
  assert.ok(validTrack(f.track))
  assert.ok(!validTrack([{ ...start, sticks: [9] }, f.track[1]]))
  f.play()
  f.advance(0)
  f.advance(.085)
  assert.deepEqual(f.eye.sticks, [.7, -.8, .1, -.2, .9])
  f.advance(.025)
  assert.deepEqual(f.eye.sticks, [0,0,0,0,0])
  assert.ok(f.eye.z < f.track[1].z)
})

test('one completed path survives empty starts and is replaced on stop', () => {
  const f = new Flight({ ...start })
  f.record()
  f.advance(.1)
  f.stop()
  const first = f.track
  f.record()
  f.stop()
  assert.equal(f.track, first)
  f.record()
  f.input.turn = 1
  f.advance(.07)
  f.play()
  assert.ok(!f.playing)
  assert.equal(f.track, first)
  f.stop()
  assert.notEqual(f.track, first)
  assert.equal(duration(f.track), .07)
  f.play()
  f.record()
  assert.ok(!f.take)
})

test('a bad take cannot replace the last good recording and sparse data is rejected', () => {
  const good = [start, { ...start, t: 1 }]
  const f = new Flight({ ...start }, good)
  f.record()
  f.sticks = [0, 0, NaN, 0, 0]
  f.advance(.1)
  f.stop()
  assert.ok(f.rejected)
  assert.equal(f.track, good)
  assert.ok(!validTrack(Array(2)))
  assert.ok(!validTrack([{ ...start, sticks: Array(5) }, good[1]]))
})

test('looking around leaves an outlying preset in place and immersion follows the flown eye', () => {
  const initial = { ...start, roll: Math.PI, z: 33, pitch: 1.55, fov: 150, y: -1 }
  const f = new Flight({ ...initial })
  f.input.turn = .1
  f.advance(.1, { at: () => 5 })
  assert.deepEqual({ ...f.eye, yaw: 0 }, initial)
  const rig = new CameraRig()
  const settings = { ...defaults, diveEnabled: true }
  const draw = () => rig.update(1, 55, 0, settings, undefined, { time: 0, poolLevel: () => 0 }, f.eye, .1)
  draw()
  assert.equal(rig.dive.immersion, 1)
  f.input.lift = 1
  for (let i = 0; i < 10; i++) f.advance(.1)
  draw()
  assert.equal(rig.dive.immersion, 0)
  assert.equal(rig.dive.depth, -f.eye.y)
  assert.equal(rig.camera.fov, 150)
})

test('precision keeps Record in the pilot and switching to controls fires once per key press', () => {
  const pad = new PilotControls()
  const fired = []
  const fire = action => {
    fired.push(action)
    if (action === 'Controls') pad.clear()
  }
  pad.press({ key:'R', code:'KeyR', shiftKey:true }, fire)
  pad.device.release({key:'r', code:'KeyR'})
  pad.press({ key:'c', code:'KeyC' }, fire)
  pad.read(.05, [], .1, fire)
  assert.deepEqual(fired, ['Record', 'Controls'])
})

test('forward flight clears rising ground and a submerged opening keeps its initial depth', () => {
  const f = new Flight({ ...start, y: 1 })
  f.input.drive = 1
  for (let i = 0; i < 30; i++) {
    const bank = { at: (_, z) => Math.min(7, 10 - z) }
    f.advance(.1, bank)
    assert.ok(f.eye.y >= bank.at(f.eye.x, f.eye.z) + .35)
  }
  const dive = new Flight({ ...start, y: -2 })
  dive.input.drive = 1
  dive.advance(.1, { at: () => -3 })
  assert.equal(dive.eye.y, -2)
  const shore = { at: (_, z) => Math.min(2, 6 - z) }
  for (let i = 0; i < 20; i++) {
    dive.advance(.1, shore)
    assert.ok(dive.eye.y >= shore.at(dive.eye.x, dive.eye.z) + .35)
  }
})

test('angle seam takes the short path and recording stops after five minutes', () => {
  const track = [{ ...start, yaw: 3.12 }, { ...start, yaw: -3.12, t: 1 }]
  assert.ok(Math.abs(pose(track, .5).yaw - Math.PI) < 1e-7)
  const f = new Flight({ ...start })
  f.record()
  for (let i = 0; i < 3010; i++) f.advance(.1)
  assert.ok(!f.take && validTrack(f.track))
  assert.equal(duration(f.track), 300)
  assert.equal(f.advance(.1), false)
})

test('pilot input waits for neutral, fires once, learns swaps and releases an unplugged pad', () => {
  const p = new PilotControls()
  const pad = { connected:true, id:'Pilot', mapping:'standard', index:0, axes:[0,0,0,0],
    buttons: Array.from({length:17}, (_,i) => ({value: Number(i === 8), pressed:false})) }
  const events = []
  const sample = (pads=[pad]) => p.read(.05, pads, .1, a => { if (a === 'Record') events.push(a) })
  sample()
  assert.deepEqual(events, [])
  pad.buttons[8].value = 0
  sample()
  pad.buttons[8].value = 1
  pad.axes[1] = -1
  sample()
  assert.ok(sample().drive > .4)
  assert.deepEqual(events, ['Record'])
  assert.equal(sample([]).drive, 0)
  p.learn('Record')
  pad.axes[1] = pad.buttons[8].value = 0
  sample()
  pad.buttons[3].value = 1
  sample()
  assert.equal(p.source('Record'), 'pad:b3')
  assert.equal(p.source('Fold'), 'pad:b8')
  assert.deepEqual(events, ['Record'])
  p.press({key:'r',code:'KeyR'}, a => events.push(a))
  p.device.release({key:'r',code:'KeyR'})
  sample()
  assert.deepEqual(events, ['Record','Record'])
})

function testFlight() {
  const earned = new Set()
  const progress = { round: 1, reach(id, value, round = this.round) {
    if (round === this.round && value === 1) earned.add(id)
  } }
  const log = new FlightTrials(progress)
  const flight = new Flight({ ...start })
  const record = (drive, folded, seconds = 2) => {
    flight.record()
    log.observe(flight, folded)
    flight.input.drive = drive
    for (let i = 0; i < seconds * 10; i++) {
      flight.advance(.1)
      log.observe(flight, folded)
    }
    flight.stop()
    log.observe(flight, folded)
    return log.saving(flight.track)
  }
  return { log, earned, progress, flight, record }
}

test('saved flight medals require movement, a committed write and the same achievement round', () => {
  const { record, earned, progress } = testFlight()
  assert.equal(record(0, true), undefined)
  assert.equal(record(1, false, .5), undefined)
  const failed = record(1, true)
  assert.equal(typeof failed, 'function')
  assert.equal(earned.size, 0)
  const late = record(1, true)
  progress.round++
  late()
  assert.equal(earned.size, 0, 'A pending save cannot undo Start over')
  record(1, false)()
  assert.deepEqual([...earned], ['pilotRecord'])
  const save = record(-1, true)
  record(0, false)
  save()
  assert.deepEqual([...earned], ['pilotRecord','pilotFold'])
})

test('folding on a still frame and stopping a replay early do not complete the flight tests', () => {
  const { flight, earned, log } = testFlight()
  flight.record()
  for (let i = 0; i < 25; i++) {
    flight.input.turn = i < 11 ? 1 : 0
    flight.advance(.1)
    log.observe(flight, i >= 12)
  }
  flight.stop()
  log.observe(flight, false)
  log.saving(flight.track)()
  assert.deepEqual([...earned], ['pilotRecord'])
  flight.play()
  log.observe(flight, false)
  flight.advance(.1)
  flight.advance(.1)
  flight.stop()
  log.observe(flight, false)
  assert.equal(earned.has('pilotReplay'), false)
  flight.play()
  log.observe(flight, false)
  while (flight.playing) {
    flight.advance(.1)
    log.observe(flight, false)
  }
  assert.equal(earned.has('pilotReplay'), true)
})

test('the pilot counts both gamepad axes only during manual steering', () => {
  const { flight, log, earned } = testFlight()
  const controls = new PilotControls()
  const read = axes => {
    flight.input = controls.read(.1, [{ id: 'Pad', index: 0, mapping: 'standard', connected: true, buttons: [], axes }], .16, () => {})
    log.steer(controls, flight)
  }
  read([0,-1,1,0])
  read([0,0,0,0])
  controls.testing = true
  read([0,-1,1,0])
  controls.testing = false
  flight.playing = true
  read([0,-1,1,0])
  flight.playing = false
  read([0,-1,0,0])
  assert.equal(earned.size, 0)
  read([0,-1,1,0])
  assert.deepEqual([...earned], ['padFly'])
})
