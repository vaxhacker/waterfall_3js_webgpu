import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './src/sim/pathfinder'
    export { FlightTrials } from './src/achievements/flight'
    export { keepPaths, pathPending, recordedScenes, savedPath, scenePath } from './src/path-store'
    export { PathClock } from './src/sim/path-clock'
    export { PilotControls } from './src/controls/pilot'
    export { CameraRig } from './src/sim/camera'
    export { Simulation } from './src/sim/dynamics'
    export { sceneJSON, restoreScene } from './src/sim/config'
    export { shareURL, readShare } from './src/sim/share'
    export { defaults } from './src/sim/settings'` },
  platform: 'node', bundle: true, format: 'esm', write: false, target: 'es2022',
  loader: { '.bin': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { keepPaths, pathPending, recordedScenes, savedPath, scenePath, PathClock, CameraRig, Flight, FlightTrials, pose, duration, defaults, validTrack, PilotControls,
  Simulation, sceneJSON, restoreScene, shareURL, readShare } =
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

test('right stick pitches the pilot independently of D-pad zoom and supports inversion', () => {
  const p = new PilotControls()
  p.lag = 0
  const pad = { connected:true, id:'Test', index:0, mapping:'standard', axes:[0,0,0,0],
    buttons:Array.from({ length:17 }, () => ({ value:0 })) }
  const read = () => p.read(.1, [pad], .16, () => {})
  read()
  pad.axes[3] = -1
  assert.equal(read().tilt, 1)
  pad.axes[3] = 1
  assert.equal(read().tilt, -1)
  p.inverted = true
  assert.equal(read().tilt, 1)
  pad.axes[3] = 0
  pad.buttons[12].value = 1
  assert.equal(read().zoom, 1)
  assert.equal(read().tilt, 0)
})

test('a DualSense without a standard mapping pitches with its right stick until reassigned', () => {
  const p = new PilotControls()
  p.lag = 0
  const pad = { connected:true, id:'DualSense', index:0, mapping:'', axes:[0,0,0,-1,-1,0], buttons:[] }
  const read = () => p.read(.1, [pad], .16, () => {})
  read()
  pad.axes[5] = 1
  assert.equal(read().tilt, -1)
  p.learn('Climb')
  pad.axes[5] = 0
  read()
  pad.axes[5] = 1
  read()
  assert.equal(p.source('Climb'), 'raw:a5+')
  pad.axes[5] = 0
  read()
  pad.axes[5] = 1
  const moved = read()
  assert.equal(moved.lift, 1)
  assert.equal(moved.tilt, 0)
})

test('precision keeps Record in the pilot and switching to controls fires once per key press', () => {
  const pad = new PilotControls()
  const fired = []
  const fire = action => {
    fired.push(action)
    if (action === 'Controls') pad.clear()
  }
  assert.equal(pad.assignments.get('key:shift+r'), 'Record')
  assert.equal(pad.assignments.get('key:shift+c'), 'Controls')
  assert.equal(pad.assignments.has('key:shift+p'), false)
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
  const assignments = p.assignments
  assert.equal(assignments.get('pad:b8'), 'Record')
  assert.equal(assignments.get('pad:b7'), 'Climb')
  p.learn('Record')
  pad.axes[1] = pad.buttons[8].value = 0
  sample()
  pad.buttons[3].value = 1
  sample()
  assert.equal(p.source('Record'), 'pad:b3')
  assert.equal(p.source('Fold'), 'pad:b8')
  assert.equal(assignments.get('pad:b3'), 'Record')
  assert.equal(assignments.get('pad:b8'), 'Fold')
  assert.equal(assignments.get('key:r'), 'Record')
  assert.deepEqual(events, ['Record'])
  p.press({key:'r',code:'KeyR'}, a => events.push(a))
  p.device.release({key:'r',code:'KeyR'})
  sample()
  assert.deepEqual(events, ['Record','Record'])
  p.reset()
  assert.equal(assignments.get('pad:b3'), 'Fold')
  assert.equal(assignments.get('pad:b8'), 'Record')
})

test('the tour clock seeks both directions and holds the end of short recordings', () => {
  const clock = new PathClock(), visit = {}
  const path = [start, { ...start, x: 4, t: 2 }]
  for (const t of [0, 1.75, 1.75, .25, 12]) {
    clock.update(visit, path, 100, t)
    assert.equal(clock.current.eye.x, Math.min(4, t * 2))
    assert.equal(clock.current.time, Math.min(t, 2))
  }
})

test('early exit holds the frame reached and starts the other camera at zero, even on a repeat', () => {
  const clock = new PathClock(), path = [start, { ...start, x: 4, t: 2 }]
  clock.update({}, path, 0, .25)
  const left = clock.current.eye
  assert.equal(left.x, .5)
  const right = clock.transition(path, false)
  assert.deepEqual(right, start)
  assert.equal(clock.current.eye, left)
  assert.deepEqual(clock.transition(undefined, true), start)
  assert.deepEqual(clock.current.eye, start)
  clock.update({}, path, 1, .01)
  assert.equal(clock.current.time, .01)
  assert.equal(clock.transition(undefined, false), undefined)
  clock.transition(undefined, true)
  assert.equal(clock.current, undefined)
})

test('a standalone path loops until manual input, then starts afresh on a new visit', () => {
  const clock = new PathClock(), visit = {}
  const path = [start, { ...start, x: 4, t: 2 }]
  clock.update(visit, path, 3)
  assert.equal(clock.current.time, 0)
  clock.update(visit, path, 2.25)
  assert.equal(clock.current.time, .25)
  clock.release(visit)
  clock.update(visit, path, .1)
  assert.equal(clock.current, undefined)
  clock.update({}, path, .1)
  assert.equal(clock.current.time, 0)
})

test('two departures in one callback hand off A to B and then B to C, even when a tour starts', () => {
  const path = x => [{ ...start, x }, { ...start, t:10, x:x + 2 }]
  const clock = new PathClock(), a = path(0), b = path(3), c = path(6)
  clock.update({}, a, 0, 2)
  assert.equal(clock.transition(b, false).x, 3)
  assert.equal(clock.current.eye.x, .4)
  clock.arrive({}, b, 0)
  assert.equal(clock.transition(c, false).x, 6)
  assert.equal(clock.current.eye.x, 3)
  clock.arrive({}, c, 0)
  assert.equal(clock.transition(c, false).x, 6)
  assert.equal(clock.current.eye.x, 6)
})

test('replacing a waiting destination keeps A until C and never borrows B’s camera', () => {
  const clock = new PathClock()
  const path = x => [{ ...start, x }, { ...start, t:10, x:x + 2 }]
  const a = path(0), b = path(9), c = path(3)
  clock.update({}, a, 0, 2)
  assert.equal(clock.transition(b, false).x, 9)
  clock.cancelJoin()
  assert.equal(clock.transition(c, false).x, 3)
  assert.equal(clock.current.eye.x, .4)
  clock.transition(c, true)
  assert.equal(clock.current.eye.x, 3)
  // A storage rollback happens while fading. Keep the displayed take
  // through landing and its hold. The following visit reads the old one.
  const visit = {}
  clock.arrive(visit, b, 0)
  clock.update(visit, b, 0, 1)
  assert.equal(clock.current.eye.x, 3.2)
  clock.update({}, b, 0)
  assert.equal(clock.current.eye.x, 9)
})

test('Stop during a fade keeps the incoming track unless the pilot took over that side', () => {
  const path = [start, { ...start, t:2 }]
  for (const steer of [false, true]) {
    const clock = new PathClock(), visit = {}
    clock.update(visit, path, 0, 1)
    clock.release(visit)
    clock.transition(path, false)
    clock.transition(path, true)
    if (steer) clock.release(visit, true)
    clock.cancelJoin()
    clock.update(visit, path, 0)
    assert.equal(clock.current?.time, steer ? undefined : 0)
  }
})

test('stopping a paused tour preserves its position, including a held last frame', () => {
  const clock = new PathClock(), visit = {}, path = [start, { ...start, t:2 }]
  for (const time of [.8, 2]) {
    clock.update(visit, path, 0, time)
    clock.update(visit, path, 0)
    assert.equal(clock.current.time, time)
    clock.update(visit, path, .25)
    assert.equal(clock.current.time, (time + .25) % 2)
  }
})

test('manual control during an arriving fade lasts through its hold and releases on the next visit', () => {
  const clock = new PathClock(), a = {}, b = {}, path = [start, { ...start, t:2 }]
  clock.update(a, path, 0, 1)
  clock.transition(path, true)
  clock.release(a, true)
  assert.equal(clock.transition(path, true), undefined)
  clock.arrive(b, path, 0)
  clock.update(b, path, 0, 1)
  assert.equal(clock.current, undefined)
  clock.update({}, path, 0, 0)
  assert.equal(clock.current.time, 0)
})

test('zoom and orbit preserve an outlying flight target, and panning can ease it back', () => {
  const rig = new CameraRig()
  const s = { ...defaults, path: 'Manual', smoothing: 0, frameYaw: 0, framePitch: 0,
    frameX: 0, frameY: 2, frameZ: 0, frameRadius: 14, intro: 0, breath: 0 }
  rig.frame(s)
  rig.update(1, s.fov, 0, s)
  rig.advance(5, s, new Set(['d', 'e', 'w']))
  const target = rig.target.clone()
  assert.ok(target.x > 10 && target.y > 12 && target.z < -10)
  rig.zoomBy(1)
  rig.advance(1 / 60, s, new Set())
  assert.ok(rig.radius > s.frameRadius)
  assert.deepEqual(rig.target, target)
  rig.orbitBy(1, 0)
  rig.advance(1 / 60, s, new Set())
  assert.ok(rig.yaw < 0)
  assert.deepEqual(rig.target, target)
  rig.panBy(1, -1)
  rig.advance(1 / 60, s, new Set())
  assert.ok(rig.target.x < target.x && rig.target.y < target.y && rig.target.z === target.z)
  assert.ok(rig.target.distanceTo(target) < .05)
  // A recorded eye can also be outside the ordinary flight range.
  rig.takeOver({ ...start, x: 31 })
  rig.editHandoff({ path: 'Manual' })
  rig.update(1, s.fov, 0, s)
  rig.advance(.1, s, new Set(['a']))
  assert.ok(Math.abs(rig.target.x - 30.7) < 1e-8)
})

test('entering Fly preserves the displayed pose without recording camera shake into it', () => {
  const rig = new CameraRig()
  const s = { ...defaults, intro: 0, breath: 0, roll: 22, rigShake: 3, rigBuzz: 2, rigKick: 5 }
  for (const reduced of [false, true]) {
    rig.frame(s)
    rig.reducedMotion = reduced
    rig.arrival = .12
    rig.lookBy(.2, -.1, .3)
    rig.update(1, s.fov, 0, s)
    const position = rig.camera.position.clone(), rotation = rig.camera.quaternion.clone()
    const flight = new Flight(rig.pilotFrame())
    assert.deepEqual(rig.fork().pilotFrame(), flight.eye)
    rig.update(1, s.fov, 0, s, undefined, undefined, flight.eye)
    assert.ok(rig.camera.quaternion.angleTo(rotation) < 1e-6)
    assert.deepEqual(rig.camera.position, position)
    const clean = rig.fork()
    clean.reducedMotion = true
    clean.update(1, s.fov, 0, s, undefined, undefined, flight.eye)
    assert.equal(clean.camera.quaternion.angleTo(rotation) < 1e-6, reduced)
  }
})

test('taking over a steep banked eye preserves its optical axis, roll and field of view', () => {
  const rig = new CameraRig()
  const eye = { ...start, pitch:1.1, roll:.5, fov:16, x:31, y:4, z:6 }
  rig.update(1, 45, 0, defaults, undefined, undefined, eye)
  const position = rig.camera.position.clone()
  const rotation = rig.camera.quaternion.clone()
  rig.takeOver(eye)
  rig.update(1, 45, 0, defaults)
  assert.ok(rig.camera.position.distanceTo(position) < 1e-9)
  rig.zoomBy(1)
  rig.advance(.1, defaults, new Set(), true)
  rig.update(1, 45, 0, defaults)
  assert.ok(rig.camera.position.distanceTo(position) < .01)
  assert.ok(rig.camera.quaternion.angleTo(rotation) < 1e-6)
  assert.equal(rig.camera.fov, 16)
  const changed = { ...defaults, fov:75, roll:30, path:'Orbit', drift:1 }
  const fork = rig.fork()
  fork.editHandoff({ fov:75, roll:30 })
  rig.update(1, 75, 0, changed)
  assert.equal(rig.camera.fov, 16)
  assert.ok(rig.camera.quaternion.angleTo(rotation) < 1e-6)
  rig.editHandoff({ fov:75 })
  rig.update(1, 75, 0, changed)
  assert.equal(rig.camera.fov, 75)
  assert.ok(rig.camera.quaternion.angleTo(rotation) < 1e-6)
  rig.editHandoff({ roll:30 })
  rig.update(1, 75, 0, changed)
  assert.ok(Math.abs(rig.camera.rotation.z - Math.PI / 6) < 1e-6)
  rig.editHandoff({ path:'Orbit' })
  rig.update(1, 75, 0, changed)
  const before = rig.camera.position.clone()
  rig.advance(.1, changed, new Set())
  rig.update(1, 75, 0, changed)
  assert.ok(rig.camera.position.distanceTo(before) > .01)
  rig.frame(defaults)
  rig.update(1, 45, 0, defaults)
  assert.equal(rig.camera.fov, 45)
})

test('a PATHFINDER handoff keeps the same shot in scene files and shared links', async () => {
  const rig = new CameraRig(), sim = new Simulation()
  const settings = { ...defaults, path: 'Orbit', roll: 20, fov: 75 }
  rig.frame(settings)
  const check = async () => {
    rig.update(1, settings.fov, 0, settings)
    const json = sceneJSON(settings, rig, sim, 0)
    const position = rig.camera.position.clone(), rotation = rig.camera.quaternion.clone()
    const { fov } = rig.camera, { manualLens } = rig
    const compare = (text, loaded, simulation) => {
      const { settings: copy } = restoreScene(text, loaded, simulation)
      loaded.update(1, copy.fov, 0, copy)
      assert.deepEqual(loaded.manualLens, manualLens)
      assert.ok(loaded.camera.position.distanceTo(position) < 1e-8)
      assert.ok(loaded.camera.quaternion.angleTo(rotation) < 1e-6)
      assert.equal(loaded.camera.fov, fov)
    }
    // A/B Cancel restores its saved file into the live rig after the mix.
    rig.frame(defaults)
    compare(json, rig, sim)
    const link = await shareURL(json, 'https://example.test/')
    compare(await readShare(new URL(link).hash), new CameraRig(), new Simulation())
  }
  for (const pitch of [1.1, -Math.PI / 2, Math.PI / 2, .2]) {
    rig.takeOver({ ...start, pitch, roll: .5, fov: 16 })
    rig.zoom(1)
    await check()
  }
  rig.editHandoff({ fov: 75 })
  await check()
  rig.editHandoff({ roll: 20 })
  await check()
  rig.takeOver({ ...start, pitch: 1.1 })
  rig.editHandoff({ path: 'Orbit' })
  assert.equal(rig.manualLens, undefined)
  await check()
})

test('legacy steep handoffs open and invalid camera data leaves the active shot intact', () => {
  const rig = new CameraRig(), sim = new Simulation()
  const scene = JSON.parse(sceneJSON(defaults, rig, sim, 0))
  assert.ok(!('manualLens' in scene.camera))
  for (const pitch of [-1.1, Math.PI / 2]) {
    scene.camera.pitch = pitch
    restoreScene(JSON.stringify(scene), rig, sim)
    rig.update(1, defaults.fov, 0, defaults)
    assert.equal(rig.camera.rotation.x, -pitch)
  }
  const original = sceneJSON(defaults, rig, sim, 0)
  for (const patch of [{ pitch: -1.6 }, { pitch: 1.6 }, { manualLens: [] },
    { manualLens: { roll: '0' } }, { manualLens: { fov: 180 } }, { manualLens: { fov: 0 } }]) {
    const text = JSON.stringify({ ...scene, camera: { ...scene.camera, yaw: 2, ...patch } })
    assert.throws(() => restoreScene(text, rig, sim))
    assert.equal(sceneJSON(defaults, rig, sim, 0), original)
  }
})

test('entering Fly during a manual dive observes the pilot and keeps the orbit descent for Off', () => {
  const rig = new CameraRig(), sim = new Simulation()
  const settings = { ...defaults, path: 'Manual', diveEnabled: false, depth: 3, intro: 0, breath: 0 }
  rig.radius = 5
  const draw = eye => rig.update(1, settings.fov, 0, settings, undefined, sim, eye, .1)
  for (let i = 0; i < 12; i++) rig.advance(.1, settings, new Set(['q']), true)
  draw()
  const position = rig.camera.position.clone()
  const { x, y, z } = position
  assert.equal(rig.dive.immersion, 1)
  draw({ ...start, x, y, z })
  assert.equal(rig.dive.immersion, 1)
  assert.equal(rig.camera.position.y, y)
  draw(start)
  assert.equal(rig.dive.immersion, 0)
  assert.equal(rig.camera.position.y, start.y)
  draw({ ...start, x: settings.basin, y, z })
  assert.equal(rig.dive.active, false)
  draw()
  assert.equal(rig.dive.immersion, 1)
  assert.ok(rig.camera.position.distanceTo(position) < 1e-8)
  rig.takeOver({ ...start, x, y, z })
  draw()
  assert.equal(rig.dive.immersion, 1)
  assert.ok(rig.camera.position.distanceTo(position) < 1e-8)
  settings.hardFloor = true
  draw({ ...start, x, y, z })
  assert.equal(rig.dive.active, false)
})

test('editor browsing retains both live tracks and invalid takes cannot replace a good recording', async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
  const path = [start, { ...start, t:2 }]
  const saved = new Map([['A', path], ['B', path], ['broken', new Array(2)]])
  const store = {
    get: key => ({ result:structuredClone(saved.get(key)) }),
    getAllKeys: () => ({ result:[...saved.keys()] }),
    put: (value, key) => { saved.set(key, value); return { result:key } },
  }
  const db = {
    close() {},
    transaction() {
      const tx = { objectStore: () => store }
      queueMicrotask(() => tx.oncomplete())
      return tx
    },
  }
  const indexedDB = { open() {
    const request = { result:db }
    queueMicrotask(() => request.onsuccess())
    return request
  } }
  Object.defineProperty(globalThis, 'indexedDB', { configurable:true, value:indexedDB })
  try {
    keepPaths('A', 'B')
    const a = await scenePath('A'), b = await scenePath('B')
    for (const scene of 'CDEFGHIJKLM') await scenePath(scene)
    assert.equal(savedPath('A'), a)
    assert.equal(savedPath('B'), b)
    await assert.rejects(scenePath('A', Array(2)), /Invalid/)
    assert.equal(saved.get('A'), path)
    assert.equal(savedPath('A'), a)
    const replacement = [{ ...start, x:9 }, { ...start, t:2, x:10 }]
    const writing = scenePath('A', replacement)
    assert.equal(savedPath('A'), replacement, 'a quick reopen uses the new take immediately')
    await writing
    assert.equal(saved.get('A'), replacement)
    await assert.rejects(scenePath('broken'), /Unreadable/)
    assert.deepEqual(await recordedScenes(), new Set(['A', 'B']))
  } finally {
    keepPaths()
    if (previous) Object.defineProperty(globalThis, 'indexedDB', previous)
    else delete globalThis.indexedDB
  }
})

test('a stalled local read releases the tour and cannot take over when it finally completes', async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
  const tx = { objectStore: () => ({ get: () => ({ result: [start, { ...start, t: 2 }] }) }) }
  const open = { result: { transaction: () => tx, close() {} } }
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: { open: () => open } })
  try {
    const read = scenePath('Stalled')
    assert.equal(pathPending('Stalled'), true)
    // Start the transaction before expiry. A database that opens only
    // after the timeout no longer starts a transaction at all.
    open.onsuccess()
    await assert.rejects(read, /timed out/)
    assert.equal(pathPending('Stalled'), false)
    tx.oncomplete()
    await Promise.resolve()
    assert.equal(savedPath('Stalled'), undefined)
  } finally {
    if (previous) Object.defineProperty(globalThis, 'indexedDB', previous)
    else delete globalThis.indexedDB
  }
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

test('a path handoff needs two distinct recordings and both cameras under tour control', () => {
  const a = [start, { ...start, t: 1, y: 12 }], b = [start, { ...start, t: 1, x: 4 }]
  for (const [out, incoming, join] of [[a, a, false], [a, undefined, false], [undefined, b, false], [a, b, true]]) {
    for (const swapped of [true, false]) {
      const clock = new PathClock(), visit = {}
      clock.update(visit, out, 0, 0)
      assert.equal(clock.joiningPaths, false)
      clock.transition(incoming, swapped)
      assert.equal(clock.joiningPaths, join)
      clock.release(visit, swapped)
      assert.equal(clock.joiningPaths, false)
      clock.cancelJoin()
      assert.equal(clock.joiningPaths, false)
    }
  }
})
