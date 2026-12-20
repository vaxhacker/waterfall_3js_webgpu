import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deflateSync } from 'node:zlib'
import { build } from 'esbuild'
import { m, setup } from './gpu-commands.mjs'

// Write the old compact forms directly. Running them through today's writer
// first would strip the retired controls before the reader sees them.
function oldLink(type, value) {
  return `#${type}=1.${deflateSync(JSON.stringify(value)).toString('base64url')}`
}

test('1.1 desktop edits migrate through files, links, A/B slots and tour patches', async () => {
  const name = 'Somebody Left the Maze On'
  const current = 'Somebody Left the Lights On'
  const index = m.sceneIndex(current)
  const base = m.preset(index)
  const target = (key) => ({ key, low: 0, high: 2, at: 50, home: 1, curve: 1 })
  const range = { min: 0, max: 1, scale: 50, curve: 1 }
  const patch = {
    brickMaze: 0.8,
    mazeTime: 0.2,
    mazeWindow: 0.4,
    mazeStride: -1,
    mazeHue: 74,
    mazePolish: 0.3,
    mazeEye: 0.6,
    mazeView: 85,
    mazeBrick: 7,
    mazeBob: 0.01,
    mazeLight: 0.9,
    mystify: 1.5,
    mystCorners: 4,
    mystCopies: 9,
    mystGap: 0.1,
    mystDrag: 0.7,
    mystSeed: 3,
    mystSpeed: 1,
    flow: 6.3,
    routes: { mazeWindow: 2, flow: 1 },
    routeAmounts: { mazeWindow: { 2: 0.7 }, flow: { 1: -0.4 } },
    routeRanges: { mazeWindow: { 2: range }, flow: { 1: range } },
    macroMap: Array.from({ length: 8 }, (_, i) => ({
      label: `Control ${i + 1}`,
      targets: i ? [] : [target('mystSpeed'), target('flow')],
    })),
  }
  const verify = (s) => {
    assert.equal(s.flow, patch.flow)
    assert.deepEqual(s.routes, { flow: 1 })
    assert.deepEqual(s.routeAmounts, { flow: { 1: -0.4 } })
    assert.deepEqual(s.routeRanges, { flow: { 1: range } })
    assert.deepEqual(s.macroMap[0].targets, [target('flow')])
    assert.ok(!('mystSpeed' in s || 'brickMaze' in s))
  }

  const file = JSON.parse(m.sceneJSON(base, new m.CameraRig(), new m.Simulation(), index))
  const settings = { ...base, ...patch }
  const mix = new m.Crossfader({ settings: base, index }, index).serialize()
  mix.a = { preset: name, patch }
  mix.b = { preset: name, patch: { ...patch, flow: 7.6 } }
  const saved = JSON.stringify({ ...file, settings, preset: name, crossfader: mix })
  const compact = [name, patch, file.camera, 0, 0, 0, false, mix]
  for (const text of [saved, await m.readShare(oldLink('scene', compact))]) {
    const restored = m.restoreScene(text, new m.CameraRig(), new m.Simulation())
    assert.equal(restored.index, index)
    verify(restored.settings)
    const player = m.Crossfader.restore(JSON.parse(text).crossfader)
    verify(player.slot('A').settings)
    assert.equal(player.slot('B').settings.flow, 7.6)
    assert.equal(player.serialize().b.preset, current)
  }
  const tour = (edit) => ({
    name: 'Rehearsal',
    loop: false,
    cues: [{ scene: name, hold: 3, mode: 'Fade', out: 1, in: 1, ...edit }],
  })
  const direct = m.parseTour(JSON.stringify(tour({ settings })))
  const linked = await m.readTour(oldLink('tour', tour({ patch })))
  for (const restored of [direct, linked]) {
    assert.equal(restored.cues[0].scene, current)
    verify(restored.cues[0].settings)
  }
  // A real typo next to a retired key must still fail validation.
  const invalid = { ...patch, mazeTypo: 1 }
  await assert.rejects(m.readShare(oldLink('scene', [name, invalid, ...compact.slice(2)])))
  await assert.rejects(m.readTour(oldLink('tour', tour({ patch: invalid }))))
  assert.throws(() => m.Crossfader.restore({ ...mix, b: { preset: name, patch: invalid } }))
})

// Use the actual shell, its Lit template and Lab.animate. Bind the minimal
// host inside this bundle so other suites see no fake browser globals.
const { outputFiles } = await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
  banner: {
    js: `
      const window = { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720 }
      const requestAnimationFrame = () => 1
      const matchMedia = () => ({matches: false})
      const document = {hidden: false, querySelector: () => null}
      const customElements = {define() {}}
    `,
  },
})
const { CascadeLab } = await import(
  'data:text/javascript;base64,' +
    Buffer.from(`${outputFiles[0].text}\n//# sourceURL=cascade-controller.mjs`).toString('base64')
)

function controller() {
  const shell = new CascadeLab()
  shell.renderRoot = { querySelector: () => ({ focus() {} }), querySelectorAll: () => [] }
  shell.style = { setProperty() {}, getPropertyValue() {} }
  const lab = shell.lab
  shell.canvas = lab.canvas = { width: 1280, height: 720, clientWidth: 1280, clientHeight: 720, style: {} }
  lab.ready = true
  lab.beforeRender = shell.advanceSlides
  lab.stage.renderer = { render() {}, clear() {}, prefetch() {}, matches: () => true, syncTerrain() {} }
  lab.device = { limits: { maxTextureDimension2D: 16384 }, queue: { onSubmittedWorkDone: async () => {} } }
  lab.context = { getCurrentTexture: () => ({ width: 1280, height: 720, format: 'bgra8unorm' }) }
  lab.pacer.allow = () => true
  lab.onError = (reason) => assert.fail(reason)
  return { shell, lab }
}

test('a release reload waits for a paused fade to finish and saves the arriving cue', () => {
  const { shell, lab } = controller()
  const cues = m.presets
    .slice(0, 2)
    .map(({ name }) => ({ scene: name, mode: 'Fade', hold: 1, out: 0.5, in: 1 }))
  shell.tour = new m.TourPlayer({ name: 'Rehearsal', loop: false, cues })
  const template = shell.render()
  const hook = (property) => template.values[template.strings.findIndex((s) => s.endsWith(`${property}=`))]
  const busy = hook('.busy')
  const snapshot = hook('.snapshot')
  assert.equal(busy(), false)
  for (let i = 0; i < 17; i++) shell.advanceSlides(0.1)
  assert.equal(lab.index, 1)
  assert.equal(shell.tour.position, 0)
  assert.equal(busy(), true)
  lab.sim.paused = true
  shell.advanceSlides(0.1)
  assert.equal(busy(), true)
  lab.sim.paused = false
  for (let i = 0; i < 9; i++) shell.advanceSlides(0.1)
  assert.equal(busy(), false)
  const data = JSON.parse(snapshot())
  assert.equal(data.position, 1)
  assert.ok(data.elapsed > 0 && data.elapsed < 1)
  const resumed = new m.TourPlayer(data.tour, data.manual)
  assert.ok(resumed.seek(data.position, data.elapsed))
  assert.equal(resumed.remaining, shell.tour.remaining)
  for (const input of [undefined, -0.25, '0.5', NaN, Infinity]) {
    resumed.seek(1, input)
    assert.equal(resumed.elapsedHold, 0)
  }
  resumed.seek(1, 10)
  assert.equal(resumed.elapsedHold, 1)
  assert.equal(JSON.parse(data.scene).preset, data.tour.cues[data.position].scene)
})

test('manual ticks survive skipped frames, respect the draw budget and never leak into a load', () => {
  const { lab } = controller()
  const steps = []
  lab.stage.renderer.render = (_output, _camera, _sim, _settings, count) => steps.push(count)
  lab.pacer.allow = (now) => now > 10
  for (let i = 0; i < 27; i++) lab.step()
  lab.animate(10)
  assert.equal(lab.sim.time, 0)
  lab.animate(20)
  lab.animate(30)
  assert.deepEqual(steps, [24, 3])
  assert.ok(lab.sim.paused)
  for (const t of [lab.sim.time, lab.sim.signalTime]) assert.ok(Math.abs(t - 27 * m.STEP) < 1e-10)
  const saved = lab.json()
  lab.step()
  lab.applyScene(saved)
  lab.animate(40)
  assert.equal(steps.at(-1), 0)
})

test('the first automatic launch after a cut uses the arriving collision terrain', () => {
  const from = m.sceneIndex('Through the Ferns')
  const to = m.sceneIndex('Soft Reset')
  const { lab, shell } = controller()
  const { device, renderer, output, maps } = setup(m.preset(to))
  try {
    lab.stage.attach(renderer)
    lab.context.getCurrentTexture = () => output
    const first = (time) => {
      shell.load(to)
      lab.animate(time)
      const stone = lab.sim.bodies.find((b) => b.kind === 'stone')
      assert.ok(stone)
      return [lab.sim.time, ...stone.p.toArray(), ...stone.v.toArray()]
    }
    const fresh = first(20)
    shell.load(from)
    lab.animate(40)
    assert.deepEqual(first(60), fresh)
  } finally {
    lab.stage.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('a routed speed uses the same clock through uneven callbacks and pause', () => {
  const { lab } = controller()
  lab.settings = m.validateSettings({
    ...m.defaults,
    timeScale: 1,
    routes: { timeScale: 1 },
    rateA: 10,
    shapeA: 'Square',
    depthA: 40,
    phaseA: 30,
  })
  let now = 0
  for (let n = 0; n < 20; n++) {
    if (n === 8) {
      lab.sim.paused = true
      now += 800
      lab.animate(now)
      lab.sim.paused = false
    }
    for (const elapsed of [3, 21, 17, 6, 53]) {
      now += elapsed
      lab.animate(now)
    }
  }
  assert.ok(Math.abs(lab.sim.signalTime - 2) < 1e-9)
  assert.ok(Math.abs(lab.sim.time - 2) < 1e-9)
})

test('a reverse cutoff drains from below and a zero delay closes instantly', () => {
  const wet = {
    ...m.preset(0),
    riverEnabled: false,
    flow: 10.5,
    fallDirection: -1,
    fallDelay: 1,
    fallSmoothing: 0,
  }
  const dry = { ...wet, flow: 0 }
  const sim = new m.Simulation()
  sim.time = 86
  sim.tick(wet)
  assert.ok(Math.abs(sim.transit.seconds + 86 + m.STEP) < 1e-9)
  sim.tick(dry)
  assert.equal(sim.transit.profile[15], 0)
  assert.equal(sim.transit.profile[0], wet.flow)
  assert.equal(sim.transit.flowing(dry, 0), true)
  assert.equal(sim.transit.flowing({ ...dry, fallDelay: 0 }, 0), false)
  const stopped = { ...dry, fallDirection: 0 }
  const held = sim.transit.snapshot()
  sim.tick(stopped)
  assert.deepEqual(sim.transit.snapshot(), held)
  for (let i = 0; i < 800; i++) sim.tick(dry)
  assert.equal(sim.transit.flowing(dry, 0), false)
})

test('a late probe cannot label a paused replacement scene or block its first reading', async () => {
  const { shell, lab } = controller()
  const readings = []
  lab.onReading = (reading) => readings.push(reading)
  lab.sim.paused = true
  lab.camera.reducedMotion = true
  lab.probe = { x: 0.51, y: 0.44 }
  let finish
  lab.stage.renderer.inspect = () =>
    new Promise((resolve) => {
      finish = resolve
    })
  lab.animate(500)
  // PixelProbe allows only one outstanding map on the command device.
  lab.stage.renderer.inspect = () => undefined
  shell.load(m.sceneIndex('Golden Hour'))
  lab.animate(520)
  finish({ ...lab.probe, label: 'Previous' })
  await Promise.resolve()
  assert.deepEqual(readings, [])
  const current = { ...lab.probe, label: 'Current' }
  lab.stage.renderer.inspect = async () => current
  lab.animate(1200)
  await Promise.resolve()
  assert.deepEqual(readings, [current])
})
