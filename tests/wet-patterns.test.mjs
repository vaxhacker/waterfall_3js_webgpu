import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { deviceForAudit, globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const close = (a, b, eps = 1e-5) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`)

const dials = Object.keys(m.wetPatterns.defaults)

test('wet patterns restore off in old scenes, validate and automate through all three control paths', () => {
  const legacy = { ...m.defaults }
  for (const key of dials) delete legacy[key]
  const restored = m.validateSettings(legacy)
  assert.equal(restored.patternMix, 0)
  const read = s => Object.fromEntries(m.equations(s, 0).Weather.map(row => [row.label, row.value]))
  assert.equal(read(restored)['Wet pattern grid'], undefined)
  const active = read({ ...restored, quality: 'Low', patternMix: 50, patternScale: 2.5, patternRate: 0.5 })
  assert.equal(active['Wet pattern grid'], 96)
  close(active['Pattern tile width'], 2.4)
  close(active['Diffusion ratio'], 2)
  close(active['Growth target'], 60)
  close(active['Base activator loss'], restored.patternFeed + restored.patternKill)
  for (const key of dials) {
    assert.equal(restored[key], m.wetPatterns.defaults[key])
    assert.ok(m.assignable(key) && m.canMap(key) && m.wetPatterns.advice[key])
    const [, low, high] = m.controls[key]
    const edit = { ...restored, [key]: low, phaseA: 90, depthA: 100, routes: { [key]: 1 } }
    close(m.modulate(edit, 0)[key], high)
    close(m.modulate({ ...edit, routes: { [key]: 16 } }, 0, 1)[key], high)
    const target = { ...m.makeTarget(restored, 'macro1', key), low, high }
    close(m.targetValue(target, 100), high)
    for (const bad of [low - 1, high + 1, NaN]) assert.throws(() => m.validateSettings({ ...restored, [key]: bad }))
  }
})

test('each study maps music to growth and growth to sound, with both directions in scene links and both decks', async () => {
  const seeds = new Set()
  for (const { picture, patch, routes } of m.wetStudies) {
    const s = m.validateSettings({ ...m.defaults, ...patch, ...routes })
    seeds.add(s.patternSeed)
    assert.deepEqual(Object.keys(picture), dials)
    assert.ok(s.patternMix > 0 && !('audioLevel' in patch))
    const lanes = Object.values(s.chainLanes)
    assert.ok(lanes.includes(24) && lanes.includes(25))
    const hot = { value: 0, lane: id => +(id === 24 || id === 25) }
    const mod = m.modulate(s, 0, hot)
    for (const [key, id] of Object.entries(s.chainLanes)) {
      assert.equal(s.routes[key], 16)
      if (id === 24 || id === 25) assert.ok(key.startsWith('audio') && mod[key] > s[key])
      else assert.ok(key.startsWith('pattern'))
    }
    const glow = new Set()
    for (let i = 0; i < 80; i++) glow.add(m.modulate(s, i / 20, { value: 0, lane: () => i % 2 }).patternGlow)
    assert.ok(glow.size > 1)
    const json = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
    const url = await m.shareURL(json, 'https://example.org/')
    const scene = await m.readShare(new URL(url).hash)
    const restored = m.restoreScene(scene, new m.CameraRig(), new m.Simulation()).settings
    const mix = new m.Crossfader({ index: 0, settings: s })
    mix.seek(1)
    mix.edit(restored)
    const ab = m.Crossfader.restore(mix.serialize())
    for (const scene of [restored, ab.slot('A').settings, ab.slot('B').settings]) {
      assert.deepEqual(scene.chainLanes, s.chainLanes)
      assert.deepEqual(scene.routeAmounts, s.routeAmounts)
      for (const key of dials) assert.equal(scene[key], s[key])
    }
  }
  assert.ok(seeds.size >= 3)
})

test('audition swaps only its own links and restores user edits, ranges and instruments', () => {
  const range = { min: 0, max: 0.5, scale: 100, curve: 1 }
  const base = {
    ...m.defaults, patternSeed: 50, audioSynthTone: 917, audioLevel: 16,
    routes: { patternGlow: 17, patternPulse: 1 },
    routeAmounts: { patternGlow: { 16: -0.2 }, patternPulse: { 1: 0.9 } },
    chainLanes: { patternGlow: 3 }, routeRanges: { patternGlow: { 16: range }, patternPulse: { 16: range } },
  }
  const session = new m.WetAudition()
  const [first, second] = m.wetStudies
  const a = { ...base, ...session.apply(base, first) }
  assert.equal(session.active(a), first.name)
  assert.equal(a.chainLanes.patternGlow, 3)
  assert.equal(a.routeAmounts.patternGlow[16], -0.2)
  assert.equal(a.routeRanges.patternGlow[16], range)
  assert.ok(!a.routeRanges.patternPulse?.[16])
  assert.equal(a.routes.patternPulse, 17)
  assert.equal(a.routeAmounts.patternPulse[1], 0.9)
  assert.equal(a.audioLevel, 16)
  const b = { ...a, ...session.apply(a, second), patternFeed: 0.022 }
  assert.equal(session.active(b), second.name)
  assert.equal(b.audioSynthTone, 917)
  assert.equal(b.routes.patternPulse, 1)
  assert.equal(b.routeRanges.patternPulse[16], range)
  assert.deepEqual({ ...b, ...session.restore(b) }, { ...base, patternFeed: b.patternFeed })
  assert.equal(session.active(b), undefined)
  const c = { ...base, ...session.apply(base, first) }
  const d = { ...base, ...session.apply(base, second) }
  assert.equal(session.active(c), first.name)
  assert.equal(session.active(d), second.name)
  assert.equal(session.restore({ ...c, routes: { ...c.routes } }), undefined)
  assert.deepEqual({ ...d, ...session.restore(d) }, base)
  assert.equal(session.active(c), first.name)
})

test('scene sensor lookup skips score lanes and preserves the saved compressor dial', () => {
  const ids = new Set()
  for (const [index, { level, trigger }] of m.sceneSensors.entries()) {
    for (const id of [level, trigger]) {
      assert.equal(m.sensorIndex(id), index)
      assert.equal(m.isTrigger(id), id === trigger)
      assert.equal(m.scoreSource(id), undefined)
      assert.equal(m.sceneMask({ ...m.defaults, routes: { flow: 16 }, chainLanes: { flow: id } }), 1 << index)
      assert.equal(m.sceneMask({ ...m.defaults, audioGlueMix: 25, audioGlueSource: m.detectorLanes.indexOf(id) }), 1 << index)
      assert.ok(!ids.has(id))
      ids.add(id)
    }
  }
  assert.deepEqual(m.detectorLanes.slice(0, 21), [-1, ...Array.from({ length: 18 }, (_, i) => i), 24, 25])
  for (let id = 22; id <= 23; id++) {
    assert.equal(m.sensorIndex(id), -1)
    assert.ok(m.scoreSource(id) && !m.isTrigger(id))
    assert.equal(m.sceneMask({ ...m.defaults, routes: { flow: 16 }, chainLanes: { flow: id } }), 0)
  }
  for (const id of [0, 18, 19, 20, 21, 24.5, '25', 999]) assert.throws(() => m.validateSettings({ ...m.defaults, chainLanes: { flow: id } }))
})

test('newly occupied sites step bass once per crossing, respecting cooldown, occupancy hysteresis and reset', () => {
  const sim = new m.Simulation()
  const chain = new m.Sidechain(() => undefined)
  const s = { ...m.defaults, ...m.wetStudies[0].patch, ...m.wetStudies[0].routes, patternMix: 100, sceneDepth: 58 }
  chain.syncWater(sim, s)
  assert.ok(chain.listens(24) && chain.listens(25) && !chain.listens(19))
  const level = chain.scene.trigger(25)
  const clock = new m.SceneClock(id => chain.scene.trigger(id))
  const notes = []
  const play = ordinal => notes.push(ordinal)
  const { patterns } = sim
  function sample(high, low, dt = m.STEP) {
    patterns.measure(patterns.revision, 0.75, high, low)
    chain.sampleWater(s, dt, sim)
    assert.equal(clock.update(s, play), true)
  }
  sample(0, 0)
  assert.equal(level.count, 0)
  assert.ok(chain.lane(24) > 0)
  close(chain.keyLevel(19) * 0.58, chain.lane(24))
  sample(1 << 31, 0)
  close(chain.keyLevel(20), 1)
  close(chain.lane(25), 0.58)
  sample(1, 0)
  sample(1 << 31, 0, 0.5)
  assert.deepEqual(notes, [0])
  sample(0, 1 << 31)
  sample(1 << 31, 0)
  assert.deepEqual(notes, [0, 1])
  for (const lane of [4, 5, 22, 23, 24]) {
    assert.equal(clock.update({ ...s, chainLanes: { audioSynth: lane } }, play), false)
  }
  const stale = patterns.revision
  patterns.reset()
  patterns.measure(stale, 1, 2, 0)
  assert.equal(patterns.coverage, 0)
  assert.equal(patterns.takeStrike(), 0)
  chain.sampleWater(s, m.STEP, sim)
  assert.equal(chain.lane(24), 0)
  assert.equal(chain.lane(25), 0)
  for (const patch of [{ patternMix: 0 }, { wetness: 0 }, { patternStone: 0, patternMasonry: 0 }]) {
    patterns.measure(patterns.revision, 1, 2, 0)
    chain.sampleWater({ ...s, ...patch }, m.STEP, sim)
    assert.equal(chain.lane(24), 0)
    assert.equal(chain.lane(25), 0)
    assert.equal(level.count, 2)
  }
  chain.syncWater(sim, m.defaults)
  assert.ok(!chain.listens(24) && !sim.waterInput)
})

test('the wet film keeps every fragment layout within the baseline WebGPU texture limit', () => {
  const device = deviceForAudit()
  const create = device.createPipelineLayout
  let hasField = false
  device.createPipelineLayout = spec => {
    const textures = spec.bindGroupLayouts.flatMap(group => group.entries)
      .filter(entry => entry.texture && entry.visibility & GPUShaderStage.FRAGMENT)
    hasField ||= textures.some(entry => entry.binding === 11)
    assert.ok(textures.length <= 16)
    return create(spec)
  }
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const renderer = new m.Renderer(device, 'bgra8unorm', maps, m.preset(0))
  renderer.destroy()
  maps.destroy()
  assert.ok(hasField)
  assert.equal(device.log.live, 0)
})

function updates(log) {
  return log.dispatches.filter(([entry]) => ['plant', 'grow', 'survey'].includes(entry))
}

test('one frozen exposure reads the live field, plain bypass frees it, and modulated crossings keep its seed', () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({ quality: 'Low' })
  const { log } = device
  function render(edit, steps, camera = rig) {
    log.dispatches.length = log.uniforms.length = 0
    renderer.render(output, camera, sim, { ...s, ...edit }, steps)
    const frame = log.uniforms.find(u => u.length === globalsLength)
    return [readGlobal(frame, 'wetPattern'), readGlobal(frame, 'wetMask'), readGlobal(frame, 'wetPigments')].flat()
  }
  const active = { ...m.wetStudies[1].picture }
  try {
    assert.ok(render({}, 4).every(v => v === 0))
    assert.equal(renderer.patterns, undefined)
    assert.deepEqual(updates(log), [])
    const expected = m.patternUniforms({ ...s, ...active }, 96).map(Math.fround)
    assert.deepEqual(render(active, 0), expected)
    assert.deepEqual(updates(log), [['plant', 12, 12]])
    const view = renderer.patterns.view
    for (const steps of [0, 1, 0]) {
      render(active, steps)
      assert.deepEqual(updates(log), [])
    }
    render(active, 1)
    assert.deepEqual(updates(log), [['grow', 12, 12], ['grow', 12, 12]])
    for (const patch of [{ patternRate: 0, patternPulse: 100 }, { patternMix: 0, routes: { patternMix: 16 } }]) {
      render({ ...active, ...patch }, 8)
      assert.deepEqual(updates(log), [])
      assert.equal(renderer.patterns.view, view)
    }
    const plan = m.photoPlan(output.width, output.height, { edge: 0, samples: 4, budget: 'Normal' })
    const exposure = rig.exposure(plan, m.photoSample(plan, 0, 0))
    assert.deepEqual(render({ ...active, quality: 'Ultra' }, 8, exposure), expected)
    assert.equal(renderer.patterns.view, view)
    assert.deepEqual(updates(log), [])
    render({ ...active, patternFeed: 0.06, patternRim: 1 }, 0)
    assert.deepEqual(updates(log), [])
    sim.patterns.reset()
    render(active, 0)
    assert.deepEqual(updates(log), [['plant', 12, 12]])
    render({ ...active, patternSeed: 13 }, 0)
    assert.deepEqual(updates(log), [['plant', 12, 12]])
    assert.ok(render({}, 4).every(v => v === 0))
    assert.equal(renderer.patterns, undefined)
    assert.ok(view.texture.disposed)
    assert.deepEqual(updates(log), [])
    render({ ...active, quality: 'High' }, 12)
    assert.equal(renderer.patterns.side, 192)
    assert.deepEqual(updates(log)[0], ['plant', 24, 24])
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(log.live, 0)
})

test('bounded catch-up and a single asynchronous summary only while a pattern detector is listening', async () => {
  for (const [q, mini, side, cap] of [[0, true, 64, 4], [0, false, 96, 8], [2, false, 192, 16]]) {
    const device = deviceForAudit()
    const { log } = device
    const sim = new m.Simulation()
    const chain = new m.Sidechain(() => undefined)
    const bed = device.createBuffer({ size: 256 * 256 * 4, usage: GPUBufferUsage.STORAGE })
    const grid = new m.WaveGrid(device, 128, bed)
    const film = new m.WetFilm(device, m.patternSide(q, mini))
    const s = { ...m.defaults, patternMix: 100, patternRate: 2 }
    const draw = (steps, patch = {}) => {
      log.dispatches.length = 0
      const cmd = device.createCommandEncoder()
      film.advance(cmd, grid, { ...s, ...patch }, sim, steps, false)
      device.queue.submit([cmd.finish()])
      film.submitted()
      return updates(log).map(([entry]) => entry)
    }
    try {
      assert.equal(film.side, side)
      chain.syncWater(sim, { ...s, routes: { flow: 16 }, chainLanes: { flow: 23 } })
      assert.deepEqual(draw(200), ['plant', ...Array(cap).fill('grow')])
      assert.deepEqual(draw(1), ['grow', 'grow'])
      assert.equal(log.waveCopies.length, 0)
      const resting = log.live
      chain.syncWater(sim, { ...s, audioGlueMix: 15, audioGlueSource: 20 })
      assert.ok(chain.listens(24))
      assert.equal(draw(1).at(-1), 'survey')
      assert.ok(!draw(14).includes('survey'))
      assert.equal(log.live, resting + 2)
      await Promise.resolve()
      assert.equal(draw(1).at(-1), 'survey')
      await Promise.resolve()
      assert.ok(!draw(8).includes('survey'))
      assert.equal(draw(2).at(-1), 'survey')
      await Promise.resolve()
      for (let i = 0; i < 3; i++) assert.deepEqual(draw(12, { patternRate: 0 }), [])
      assert.deepEqual(log.waveCopies.map(copy => copy.bytes), [12, 12, 12])
      assert.equal(draw(12).at(-1), 'survey')
      const meter = film.meter
      film.silence(sim)
      assert.equal(film.meter, meter)
      sim.patterns.measure(sim.patterns.revision, 0.37, 1, 0)
      await Promise.resolve()
      close(sim.patterns.coverage, 0.37)
      assert.equal(draw(1).at(-1), 'survey')
      chain.syncWater(sim, s)
      draw(1)
      sim.patterns.measure(sim.patterns.revision, 0.45, 1, 0)
      await Promise.resolve()
      close(sim.patterns.coverage, 0.45, 1e-9)
      assert.equal(log.live, resting)
      assert.equal(film.meter, undefined)
      // A scene opens on a pattern that has grown, not on its loose seeds.
      log.dispatches.length = 0
      film.advance(device.createCommandEncoder(), grid, s, sim, 0, true)
      const [first, ...rest] = updates(log).map(([entry]) => entry)
      assert.equal(first, 'plant')
      assert.ok(rest.length >= 1000 && rest.every((entry) => entry === 'grow'))
    } finally {
      film.destroy()
      grid.destroy()
      bed.destroy()
    }
    assert.equal(log.live, 0)
  }
})

test('morph keeps the layout per deck, takes the short hue path and retains both live fields across reversals', () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({
    ...m.wetStudies[0].picture, patternRim: 357, quality: 'Low',
  })
  const target = { ...s, ...m.wetStudies[1].picture, patternRim: 3 }
  const [a, b] = m.pairedMorph(s, target).at(0.5, false, 0.36)
  assert.equal(a.patternSeed, s.patternSeed)
  assert.equal(b.patternSeed, target.patternSeed)
  assert.ok(a.patternFeed > s.patternFeed && a.patternFeed < target.patternFeed)
  assert.equal(a.patternFeed, b.patternFeed)
  close(a.patternRim, 0)
  const mix = new m.Crossfader({ index: 0, settings: s }, 0)
  mix.seek(1)
  mix.edit(target)
  const stage = new m.Stage()
  stage.sim = sim
  stage.camera = rig
  stage.attach(renderer)
  const fields = new Map()
  try {
    for (const fraction of [0.3, 0.7, 0.2]) {
      mix.seek(fraction)
      const frame = mix.frame()
      stage.scrub(frame)
      stage.draw(output, frame.settings, 2, 1 / 30, 0)
      const other = stage.arriving
      assert.notEqual(stage.sim.patterns, other.sim.patterns)
      assert.notEqual(stage.renderer.patterns.view, other.renderer.patterns.view)
      for (const st of [stage, other]) {
        const field = st.renderer.patterns
        if (fields.has(field.seed)) assert.equal(fields.get(field.seed), field)
        fields.set(field.seed, field)
      }
      const revision = other.sim.patterns.revision
      stage.sim.patterns.reset()
      assert.equal(other.sim.patterns.revision, revision)
    }
    assert.deepEqual([...fields.keys()], [s.patternSeed, target.patternSeed])
  } finally {
    stage.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

// Independent periodic stencil for two small steps in the native check.
// No splash, injection or drying in this reference case.
function reaction(data, n, s) {
  const out = new Float32Array(data.length)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = 4 * (y * n + x)
    const a = data[i], b = data[i + 1]
    function lap(k) {
      let sum = -data[i + k]
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
        if (!v && !u) continue
        const neighbor = ((y + v + n) % n) * n + ((x + u + n) % n)
        sum += (v && u ? 0.05 : 0.2) * data[4 * neighbor + k]
      }
      return sum
    }
    const transfer = a * b * b
    out[i] = a + 0.9 * (s.patternDiffuse * lap(0) + s.patternFeed * (1 - a) - transfer)
    out[i + 1] = b + 0.9 * (s.patternSpread * lap(1) + transfer - (s.patternKill + s.patternFeed) * b)
  }
  return out
}

if (process.env.CASCADE_DAWN)
  test('native wet field solves Gray–Scott, samples active sites, loses dry growth and resets deterministically', async () => {
    const { gpu, globals } = nativeGpu()
    const device = await (await gpu.requestAdapter()).requestDevice()
    const previous = {}
    for (const name of ['GPUBufferUsage', 'GPUTextureUsage', 'GPUShaderStage', 'GPUMapMode']) {
      previous[name] = globalThis[name]
      globalThis[name] = globals[name]
    }
    const n = 96
    const bytes = 16 * n * n
    const B = globals.GPUBufferUsage
    device.pushErrorScope('validation')
    const bed = device.createBuffer({ size: 256 * 256 * 4, usage: B.STORAGE | B.COPY_DST })
    const grid = new m.WaveGrid(device, 128, bed)
    const film = new m.WetFilm(device, n)
    const storage = device.createBuffer({ size: bytes, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size: bytes, usage: B.MAP_READ | B.COPY_DST })
    const sample = device.createComputePipeline({
      layout: 'auto',
      compute: {
        module: device.createShaderModule({
          code: `
          @group(0) @binding(0) var film:texture_2d<f32>;
          @group(0) @binding(1) var<storage,read_write> values:array<vec4f>;
          @compute @workgroup_size(8,8)
          fn sample(@builtin(global_invocation_id) id:vec3u) {
            values[id.y*textureDimensions(film).x+id.x]=textureLoad(film,id.xy,0);
          }`,
        }),
        entryPoint: 'sample',
      },
    })
    const group = device.createBindGroup({
      layout: sample.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: film.view }, { binding: 1, resource: { buffer: storage } }],
    })
    const sim = new m.Simulation()
    const s = { ...m.defaults, wetness: 100, patternMix: 100,
      routes: { audioSynth: 16, audioMixGrainsTapeA: 16 }, chainLanes: { audioSynth: 25, audioMixGrainsTapeA: 24 } }
    const chain = new m.Sidechain(() => undefined)
    chain.syncWater(sim, s)
    // Restarted in a running scene, a pattern grows from its seeds. A scene that opens has grown already.
    const advance = (steps, patch = {}, restart = false) => {
      const cmd = device.createCommandEncoder()
      if (restart) sim.patterns.revision++
      film.advance(cmd, grid, { ...s, ...patch }, sim, steps, false)
      device.queue.submit([cmd.finish()])
      film.submitted()
    }
    const field = async () => {
      const cmd = device.createCommandEncoder()
      const pass = cmd.beginComputePass()
      pass.setPipeline(sample)
      pass.setBindGroup(0, group)
      pass.dispatchWorkgroups(n / 8, n / 8)
      pass.end()
      cmd.copyBufferToBuffer(storage, 0, read, 0, bytes)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const data = new Float32Array(read.getMappedRange()).slice()
      read.unmap()
      assert.ok(data.every(v => v >= 0 && v <= 1))
      return data
    }
    try {
      advance(0)
      const seed = await field()
      assert.ok(seed.some((v, i) => i % 4 === 1 && v > 0.4))
      advance(2)
      const live = await field()
      const expected = reaction(reaction(seed, n, s), n, s)
      for (let i = 0; i < live.length; i += 4) {
        close(live[i], expected[i], 0.0015)
        close(live[i + 1], expected[i + 1], 0.0015)
      }
      chain.sampleWater(s, m.STEP, sim)
      assert.ok(chain.lane(24) > 0 && chain.lane(24) < 1)
      assert.equal(chain.lane(25), 1)
      advance(12, { patternRate: 0, patternPulse: 100 })
      assert.deepEqual(await field(), live)
      advance(2, { patternWet: 100 }, true)
      assert.deepEqual(await field(), live)
      // Pack a full film in the low 16 bits of the solver's fourth word.
      const wave = new Uint32Array(128 * 128 * 4)
      for (let i = 3; i < wave.length; i += 4) wave[i] = 0x2000ffff
      device.queue.writeBuffer(grid.current, 0, wave)
      advance(2, {}, true)
      const splashed = await field()
      const wet = { ...s, patternFeed: s.patternFeed + 0.004 }
      const enriched = reaction(reaction(seed, n, wet), n, wet)
      assert.notDeepEqual(splashed, live)
      for (let i = 0; i < splashed.length; i += 4) {
        close(splashed[i], enriched[i], 0.0015)
        close(splashed[i + 1], enriched[i + 1], 0.0015)
      }
      device.queue.writeBuffer(grid.current, 0, wave.fill(0))
      const cliff = { patternScale: 14, patternWet: 75, rain: 100 }
      advance(8, { ...cliff, weather: 'Clear' }, true)
      const dryEdge = await field()
      advance(8, { ...cliff, weather: 'Rain' }, true)
      const rain = await field()
      assert.ok(rain.some((v, i) => i % 4 === 1 && v > dryEdge[i] + 0.05))
      advance(0, { patternSeed: 12 })
      assert.notDeepEqual(await field(), seed)
      advance(0)
      assert.deepEqual(await field(), seed)
      advance(2, { patternPulse: 100 })
      assert.notDeepEqual(await field(), live)
      for (let i = 0; i < 30; i++) advance(8, { wetness: 0 })
      assert.ok((await field()).every((v, i) => i % 4 !== 1 || v < 0.001))
      advance(0, {}, true)
      assert.deepEqual(await field(), seed)
      for (const patternKill of [0.039, 0.073]) {
        const patch = { patternKill, patternFeed: 0.078, patternPulse: 100, patternSpread: 0.75, patternRate: 2 }
        for (let i = 0; i < 80; i++) advance(12, patch)
        await field()
      }
      // Close the loop with the normal physics and control clocks. The
      // number of accents can vary with asynchronous delivery and rounding.
      for (const { name, patch, routes } of m.wetStudies) {
        const score = { ...m.preset(0), ...patch, ...routes, quality: 'Low' }
        sim.clear()
        chain.syncWater(sim, score)
        const clock = new m.SceneClock(id => chain.scene?.trigger(id))
        let notes = 0
        let brightened = false
        let accented = false
        for (let i = 0; i < 60; i++) {
          const state = m.liveSettings(score, sim, chain)
          const steps = m.advanceLive(sim, 1 / 20, score, state, chain)
          const cmd = device.createCommandEncoder()
          if (!i) grid.clear(cmd)
          grid.advance(cmd, sim, state, steps)
          film.advance(cmd, grid, state, sim, steps, i === 0)
          device.queue.submit([cmd.finish()])
          film.submitted()
          await device.queue.onSubmittedWorkDone()
          clock.update(state, () => { notes++ })
          brightened ||= state.patternGlow > score.patternGlow
          accented ||= state.audioMixGrainsTapeA > score.audioMixGrainsTapeA
        }
        assert.ok(brightened && chain.lane(24) > 0, name)
        assert.ok(chain.scene.trigger(25).count > 0, name)
        assert.ok(score.chainLanes.audioSynth === 25 ? notes > 0 : accented, name)
        assert.equal(chain.mode, undefined)
      }
      assert.equal(await device.popErrorScope(), null)
    } finally {
      film.destroy()
      grid.destroy()
      chain.disconnect()
      for (const resource of [bed, read, storage]) resource.destroy()
      device.destroy()
      Object.assign(globalThis, previous)
    }
  })
