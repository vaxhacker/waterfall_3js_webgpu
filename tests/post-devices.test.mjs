import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const programs = [...Object.entries(m.demoPrograms), ...Object.entries(m.juliaPrograms)]
const base = {
  ...m.defaults, ...m.demoPrograms['Glass rosette'], ...m.juliaPrograms['Peacock tail'],
  routes: { julia: 1, demoMix: 16, orbitX: 4 }, framePitch: 7, audioPad: 31, detailGain: .73,
  sendDemoMixSheet: 9, sendJuliaStone: 43, sendOrbitLightProps: 25, sendOrbitLensPool: 63,
}

test('SCENE.EXE and JUL1A FRACTER have disjoint owners and preserve material sends on recall', () => {
  assert.equal(new Set([...m.demoKeys, ...m.juliaKeys]).size, m.demoKeys.length + m.juliaKeys.length)
  for (const [name, keys] of [['demo', m.demoKeys], ['julia', m.juliaKeys]]) {
    for (const key of keys) assert.equal(m.instrumentFor(key), name, key)
  }
  assert.deepEqual(m.demos, ['Off', 'Tunnel', 'Kaleidoscope', 'Copper bars', 'Liquid glass'])
  for (const [name, patch] of programs) {
    const s = m.validateSettings(m.applyPatch(base, patch))
    const demo = Object.hasOwn(m.demoPrograms, name)
    const controls = demo ? ['demo', 'demoBypass', ...m.demoDials] : ['juliaBypass', ...m.orbitDials]
    assert.deepEqual(Object.keys(patch).sort(), controls.sort(), name)
    for (const key of ['routes', 'framePitch', 'audioPad', ...m.ridgeDials,
      ...(demo ? m.juliaKeys : m.demoKeys), ...m.effectKeys]) assert.deepEqual(s[key], base[key], key)
    const url = m.presetPatch(0, s)
    const restored = m.restorePatch(0, JSON.parse(JSON.stringify(url)), () => new Error(name))
    for (const key of controls) assert.equal(restored[key], s[key], key)
    const quick = Object.fromEntries(m.sceneRecipe(s).map(key => [key, s[key]]))
    const recreated = m.applyPatch(m.defaults, quick)
    for (const key of controls) assert.equal(recreated[key], s[key], key)
  }
})

test('power retains exact settings and routing through JSON, with unbypassed legacy imports', () => {
  const rig = new m.CameraRig()
  const sim = new m.Simulation()
  const muted = { ...base, ...m.demoPower(base, false), ...m.juliaPower(base, false), orbitY: -.08376 }
  const raw = m.sceneJSON(muted, rig, sim, 0)
  const { settings } = m.restoreScene(raw, rig, sim)
  for (const key of [...m.demoKeys, ...m.juliaKeys, 'routes']) assert.deepEqual(settings[key], muted[key], key)
  assert.deepEqual(m.demoPower(settings, true), { demoBypass: false })
  assert.deepEqual(m.juliaPower(settings, true), { juliaBypass: false })
  const old = JSON.parse(raw)
  delete old.settings.demoBypass
  delete old.settings.juliaBypass
  const restored = m.restoreScene(JSON.stringify(old), rig, sim).settings
  assert.equal(restored.demoBypass, false)
  assert.equal(restored.juliaBypass, false)
  assert.equal(restored.demo, settings.demo)
  assert.equal(restored.julia, settings.julia)
  assert.equal(m.demoPower(m.defaults, true).demo, 'Tunnel')
  assert.ok(m.juliaPower(m.defaults, true).julia > 0)
  for (const key of ['demoBypass', 'juliaBypass']) {
    assert.throws(() => m.validateSettings({ ...base, [key]: '1' }), new RegExp(key))
  }
})

test('active LFO and sidechain cannot cross bypass or leave coverage enabled for a muted bank', () => {
  const sampled = m.modulate({ ...base, julia: 0, demoMix: 0, depthA: 100 }, .21, .95)
  assert.ok(sampled.julia > 0 && sampled.demoMix > 0)
  const { renderer, device, rig, sim, output, maps } = setup()
  try {
    for (const demoBypass of [false, true]) for (const juliaBypass of [false, true]) {
      const s = { ...sampled, demoBypass, juliaBypass }
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, s, 0)
      const uniforms = device.log.uniforms.find(x => x.length === globalsLength)
      assert.equal(readGlobal(uniforms, 'demo')[0], demoBypass ? 0 : m.demos.indexOf(s.demo))
      assert.equal(readGlobal(uniforms, 'julia')[0], juliaBypass ? 0 : Math.fround(s.julia))
      assert.equal(readGlobal(uniforms, 'fractal')[0], Math.fround(s.detailGain))
      assert.equal(m.coverageUniforms(s)[0], (demoBypass ? 0 : 64) + (juliaBypass ? 0 : 28))
      assert.equal(m.instrumentEntry('sendDemoMixSheet', s).focus, demoBypass ? 'demoBypass' : 'sendDemoMixSheet')
      assert.equal(m.instrumentEntry('sendOrbitLensPool', s).focus, juliaBypass ? 'juliaBypass' : 'sendOrbitLensPool')
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
  assert.equal(m.instrumentEntry('demoFolds', { ...base, demo: 'Copper bars' }).focus, 'demo')
  assert.equal(m.instrumentEntry('sendOrbitLightProps', { ...base, orbitLight: 0 }).focus, 'orbitLight')
})

test('Demoscene modes share the ordinary finish pass and only routed effects allocate coverage', () => {
  const { renderer, device: { log }, rig, sim, output, maps, s } = setup()
  const draw = (patch = {}) => {
    log.draws.length = log.uniforms.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    const frame = log.uniforms.find(data => data.length === globalsLength)
    assert.equal(readGlobal(frame, 'post')[0], +s.aa)
    return log.draws.slice()
  }
  try {
    draw() // Warm the shadow map.
    const ordinary = draw()
    const initial = log.live
    assert.equal(ordinary.filter(([, pass]) => pass === 'finish').length, 1)
    for (const demo of m.demos) {
      assert.deepEqual(draw({ demo, demoMix: 1 }), ordinary)
      assert.equal(log.live, initial)
    }
    const routed = { demo: 'Copper bars', demoMix: .7, sendDemoMixSheet: 0 }
    assert.deepEqual(draw(routed), ordinary)
    assert.equal(log.live, initial + 2)
    for (const dry of [{ demoMix: 0 }, { demoBypass: true }]) {
      assert.deepEqual(draw({ ...routed, ...dry }), ordinary)
      assert.equal(log.live, initial)
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(log.live, 0)
})

test('screen drags account for scene rotation, zoom, transport time and dial limits', () => {
  const s = { ...base, orbitX: 0, orbitY: 0, juliaZoom: 1, orbitZoom: 0, detailDrift: 0, orbitTurn: 0 }
  assert.deepEqual(m.dragScreen(s, true, 0, .5, 0), { orbitX: -1.3, orbitY: 0 })
  assert.deepEqual(m.dragScreen({ ...s, orbitZoom: 1, orbitTurn: 90 }, true, 0, 0, .5), { orbitX: .65, orbitY: 0 })
  assert.deepEqual(m.dragScreen({ ...s, orbitZoom: 1, detailDrift: .5 }, true, Math.PI, 0, .5), { orbitX: .65, orbitY: 0 })
  const tight = m.dragScreen({ ...s, juliaZoom: 6, orbitZoom: 11 }, true, 0, .0025, 0)
  assert.ok(tight.orbitX < 0 && tight.orbitX > -.000001)
  assert.deepEqual(m.dragScreen(s, false, 1, -5, -5), { demoScale: .3, demoRate: 3 })
  assert.deepEqual(m.dragScreen(s, false, 1, 7, 5), { demoScale: 4, demoRate: -3 })
})

test('isolated studies respond to every program and retain the original frame at zero', () => {
  const width = 96, height = 54
  const input = Uint8ClampedArray.from({ length: 4 * width * height }, (_, i) => i % 4 === 3 ? 255 : (i * 17 + (i >> 8)) % 256)
  const output = new Uint8ClampedArray(input.length)
  const render = new m.ScreenStudy(width, height, input)
  for (const [name, patch] of programs) {
    const s = { ...base, ...patch }
    const draw = Object.hasOwn(m.demoPrograms, name)
      ? (...args) => render.demo(...args)
      : (...args) => render.orbit(...args)
    draw(output, s, .37)
    const copy = output.slice()
    assert.equal(copy.every((v, i) => v === input[i]), name === 'Clear', name)
    draw(output, { ...s, demoMix: 0, julia: 0 }, .37)
    assert.deepEqual(output, input)
    draw(output, s, .37)
    assert.deepEqual(output, copy)
  }
  assert.equal(m.ridge({ ...base, detailGain: 0 }, 1.1, .4, 1), .5)
  assert.notEqual(m.ridge(base, 1.1, .4, 1), m.ridge(base, 1.1, .4, 12))
})

test('an effect in SCENE.EXE goes on from where it is when its speed moves in an old scene', () => {
  const width = 96, height = 54, input = Uint8ClampedArray.from({ length: 4 * width * height }, (_, i) => i % 4 === 3 ? 255 : 90)
  const render = new m.ScreenStudy(width, height, input), at = (demoRate, t) => {
    const out = new Uint8ClampedArray(input.length)
    render.demo(out, { ...base, demo: 'Copper bars', demoMix: 1, demoRate }, t)
    return out
  }
  const before = at(.4, 600)
  assert.deepEqual(at(.41, 600), before)
  assert.notDeepEqual(at(.41, 602), before)
})

test('the orbit worker draws the pixels of the page, one picture at a time', () => {
  const workers = [], shown = []
  // The worker's text runs with nothing of the page in reach.
  class Thread {
    constructor(code) {
      this.self = { postMessage: (data, { transfer }) => { this.reply = structuredClone(data, { transfer }) } }
      new Function('self', code)(this.self)
      workers.push(this)
    }
    postMessage(data) { this.job = structuredClone(data) }
    finish() {
      this.self.onmessage({ data: this.job })
      this.onmessage({ data: this.reply })
    }
    terminate() { this.closed = true }
  }
  const before = Object.getOwnPropertyDescriptor(globalThis, 'Worker'), { Blob } = globalThis
  const { createObjectURL, revokeObjectURL } = URL
  globalThis.Worker = Thread
  globalThis.Blob = class { constructor([text]) { this.text = text } }
  URL.createObjectURL = blob => blob.text
  URL.revokeObjectURL = () => {}
  try {
    const raster = new m.OrbitRaster()
    const draw = (patch, width) => raster.draw(
      { plan: m.orbitPlan({ ...base, ...patch }, .37), width, height: width * 9 / 16 }, drawn => shown.push(drawn))
    for (const [name, patch] of Object.entries(m.juliaPrograms)) for (const width of [96, 64]) {
      const height = width * 9 / 16, expected = new Uint8ClampedArray(4 * width * height)
      new m.ScreenStudy(width, height, m.orbitGrid(width, height)).orbit(expected, { ...base, ...patch }, .37)
      assert.equal(draw(patch, width), true)
      assert.equal(draw({}, 32), false, 'a second picture was sent to a busy worker')
      workers[0].finish()
      const [{ pixels, spent }] = shown.splice(0)
      assert.deepEqual(pixels, expected, name)
      assert.ok(spent >= 0)
    }
    draw({}, 32)
    raster.close()
    assert.equal(workers[0].closed, true, 'nothing draws behind a hidden display')
    assert.equal(draw({}, 32), true, 'a display that is shown again never waits for the picture it left')
    assert.equal(workers.length, 2)
    // A page without a working worker draws the picture itself.
    const plan = m.orbitPlan(base, .37), expected = new Uint8ClampedArray(4 * 32 * 18)
    new m.ScreenStudy(32, 18, m.orbitGrid(32, 18)).orbit(expected, base, .37)
    shown.length = 0
    workers[1].onerror({ preventDefault() {} })
    assert.equal(workers[1].closed, true)
    assert.equal(raster.draw({ plan, width: 32, height: 18 }, drawn => shown.push(drawn)), true)
    globalThis.Worker = class { constructor() { throw Error('Blocked') } }
    assert.equal(new m.OrbitRaster().draw({ plan, width: 32, height: 18 }, drawn => shown.push(drawn)), true)
    assert.deepEqual(shown.map(({ pixels }) => pixels), [expected, expected, expected])
  } finally {
    Object.assign(globalThis, { Blob })
    Object.assign(URL, { createObjectURL, revokeObjectURL })
    if (before) Object.defineProperty(globalThis, 'Worker', before)
    else delete globalThis.Worker
  }
})
