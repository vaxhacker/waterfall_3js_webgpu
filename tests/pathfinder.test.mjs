import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './src/sim/pathfinder'
    export { PilotControls } from './src/controls/pilot'
    export { CameraRig } from './src/sim/camera'
    export { defaults } from './src/sim/settings'` },
  platform: 'node', bundle: true, format: 'esm', write: false, target: 'es2022',
  loader: { '.bin': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { CameraRig, Flight, excursion, excursions, pose, duration, defaults, validTrack, PilotControls } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const flight = () => {
  const route = excursion(0, defaults)
  return new Flight(route.points[0], route)
}
test('five scenic rails interpolate at every station and clear solid ground', () => {
  for (const [i, name] of excursions.entries()) {
    const route = excursion(i, defaults)
    assert.equal(name, route.name)
    assert.ok(validTrack(route))
    for (const p of route.points) {
      const sample = pose(route, p.t)
      for (const key of ['x','y','z','pitch','zoom']) assert.ok(Math.abs(p[key] - sample[key]) < 1e-6)
    }
    const f = new Flight(route.points[0], route)
    f.speed = -1
    f.play()
    f.advance(.05, defaults, {at: () => 20})
    assert.equal(f.time, duration(route) - .05)
    assert.equal(f.eye.y, 20.35)
    assert.ok(f.lifted > 0)
    f.seek(0)
    f.advance(.08, defaults)
    assert.ok(f.time > duration(route) - .09)
  }
})

test('free flight becomes a seekable take with independent aim and zoom', () => {
  const f = flight()
  const rig = new CameraRig()
  rig.frame(defaults)
  const before = rig.target.clone()
  f.record('Test')
  f.input.drive = .8
  f.input.turn = .5
  f.input.zoom = .1
  for (let i = 0; i < 60; i++) f.advance(1/60, defaults)
  f.finish()
  const saved = JSON.parse(JSON.stringify(f.completed))
  assert.ok(validTrack(saved))
  assert.equal(saved.points.length, 11)
  assert.ok(!validTrack({ ...saved, points:[saved.points[0], saved.points[0]] }))
  assert.ok(!validTrack({ ...saved, points:[{},{}] }))
  const mid = pose(saved, .5)
  assert.ok(mid.zoom > 1 && mid.yaw < 0)
  f.seek(.5)
  rig.update(1, 55, 0, defaults)
  f.project(rig)
  assert.ok(Math.abs(rig.camera.position.x - mid.x) < 1e-6)
  assert.deepEqual(before, rig.target)
  f.play()
  f.advance(1, defaults)
  assert.ok(!f.playing)
  assert.equal(f.time, duration(saved))
  rig.update(1, 55, 0, defaults)
  assert.ok(rig.camera.position.distanceTo(mid) > .1)
})

test('angle seam takes the short path and recording stops after five minutes', () => {
  const f = flight()
  f.track.points[0].yaw = 3.12
  f.track.points[1].yaw = -3.12
  assert.ok(Math.abs(pose(f.track, 2.5).yaw - Math.PI) < 1e-7)
  f.record('Five')
  for (let i = 0; i < 3010; i++) f.advance(.1, defaults)
  assert.ok(!f.take && validTrack(f.completed))
  assert.ok(f.completed.points.length <= 3002)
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
  pad.buttons[2].value = 1
  sample()
  assert.equal(p.source('Record'), 'pad:b2')
  assert.equal(p.source('Station'), 'pad:b8')
  assert.deepEqual(events, ['Record'])
  p.press({key:'r',code:'KeyR'}, a => events.push(a))
  p.device.release({key:'r',code:'KeyR'})
  sample()
  assert.deepEqual(events, ['Record','Record'])
})
