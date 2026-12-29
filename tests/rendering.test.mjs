import { deviceForAudit, setup, m, globalsLength, readGlobal } from './gpu-commands.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'

test('the checker has one mesh per view without displacing packed solids or drops on paused edits', () => {
  const { s, rig, sim, renderer, device, maps, output } = setup({
    checkerBall: 0.75,
    checkerFloor: 0.6,
    reflection: 100,
    model: 'Physical',
    ball: 'Cork',
  })
  try {
    sim.paused = true
    sim.float(new Vector3(0, 0, 1), s)
    sim.beginPour(new Vector3(1, 0, 1), s)
    sim.skip(new Vector3(2, 0, 3), new Vector3(0, 0, -1), s)
    for (const checkerBall of [0.75, 1.35, 0, 0.38]) {
      device.log.draws.length = 0
      renderer.render(output, rig, sim, { ...s, checkerBall }, 0)
      const calls = (vertex) => device.log.draws.filter(([name]) => name === vertex)
      assert.equal(calls('checkerVS').length, checkerBall ? 2 : 0)
      assert.deepEqual(
        calls('solidVS').map((args) => args[3]),
        [2, 2],
      )
      assert.deepEqual(
        calls('bodiesVS').map((args) => args.slice(3)),
        [[16, 0, 2]],
      )
      const checkers = sim.bodies.filter((b) => b.kind === 'Checkerball')
      assert.deepEqual(
        checkers.map((b) => b.radius),
        checkerBall ? [checkerBall] : [],
      )
      assert.equal(sim.time, 0)
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('both views retire a splash crown at its shader lifetime, even in the last ring slot', () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({ reflection: 100, crown: 1, gravity: 9.81 })
  function crowns(time, crown = 1) {
    sim.time = time
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, crown }, 0)
    return device.log.draws.filter(([name]) => name === 'crownVS').length
  }
  try {
    // Each ring holds x, z, start time and size. Ignore recent empty slots.
    sim.rings.set([3, 4, 2, 0])
    assert.equal(crowns(2), 0)
    sim.rings.set([3, 4, 2, 0.5], sim.rings.length - 4)
    assert.equal(crowns(2), 2)
    assert.equal(crowns(2.1, 0), 0)
    // At Earth gravity crownVS gives the half-size hit 0.46 × √0.5 seconds.
    assert.equal(crowns(2.325), 2)
    assert.equal(crowns(2.326), 0)
    sim.rings.set([3, 4, 2, 1], sim.rings.length - 4)
    assert.equal(crowns(2.459), 2)
    assert.equal(crowns(2.461), 0)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('shutting off the feed drains the curtain instead of erasing it', () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({
    riverEnabled: false,
    freeze: 0,
    fallDelay: 1,
    fallSmoothing: 0,
    flow: 10.5,
    spray: 100,
  })
  try {
    const render = (flow, steps = 1) => {
      const state = { ...s, flow }
      const log = device.log
      log.draws.length = log.uniforms.length = 0
      for (let n = 0; n < steps; n++) sim.tick(state)
      renderer.render(output, rig, sim, state, steps)
      return { calls: log.draws.map(([name]) => name), force: log.uniforms[0][5] }
    }
    const live = render(s.flow)
    assert.ok(live.calls.includes('fallsVS') && live.calls.includes('sprayVS'))
    const off = render(0)
    assert.equal(sim.transit.profile[0], 0)
    assert.equal(sim.transit.profile[15], 10.5)
    assert.equal(off.force, live.force)
    assert.ok(off.calls.includes('fallsVS') && off.calls.includes('sprayVS'), JSON.stringify(off))
    let dry
    for (let n = 0; n < 80; n++) dry = render(0, 10)
    assert.ok(dry.force < 0.00001)
    assert.ok(!dry.calls.includes('fallsVS') && !dry.calls.includes('sprayVS'))
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('slow motion moves the water in every frame, and a pause leaves it where it is', () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({ timeScale: 0.1, riverEnabled: true, vrSails: 0.7 })
  const plan = m.photoPlan(127, 121, { edge: 0, samples: 4, budget: 'Normal' },
    { maxTextureDimension2D: 64, maxStorageBufferBindingSize: 64 * 64 * 16, maxBufferSize: 1 << 20 })
  const print = device.createTexture({ size: [plan.passWidth, plan.passHeight], format: 'rgba16float' })
  try {
    const draw = (steps, image = output, camera = rig) => {
      device.log.uniforms.length = 0
      renderer.render(image, camera, sim, s, steps, undefined, 'rgba8unorm')
      const main = device.log.uniforms.find((u) => u.length === globalsLength && readGlobal(u, 'detail')[2] === 0)
      const falling = -renderer.bodyData[1]
      return [readGlobal(main, 'eye')[3], readGlobal(main, 'cascadePhase')[0], readGlobal(main, 'upstream')[3], falling]
    }
    sim.float(new Vector3(0, 4, 1), s)
    sim.tick(s)
    // Five frames of a 60 Hz screen share each step of the simulation.
    let last = draw(0)
    const rates = last.map(() => [])
    for (let frame = 1; frame <= 23; frame++) {
      const next = draw(sim.advance(1 / 60, s))
      for (const [i, value] of next.entries()) rates[i].push(value - last[i])
      last = next
    }
    for (const [i, name] of ['clock', 'falls', 'river', 'falling ball'].entries())
      assert.ok(Math.min(...rates[i]) > 0, `the ${name} stands still or steps back`)
    for (const i of [0, 1, 2]) assert.ok(Math.max(...rates[i]) < 1.01 * Math.min(...rates[i]), 'uneven speed')
    sim.paused = true
    assert.deepEqual(draw(0), last)
    // A photo shows the moment on the screen and leaves the shared clock alone.
    for (const paused of [true, false]) {
      sim.paused = paused
      const clock = { ...renderer.optics }
      assert.ok(sim.remainder > 0 && clock.sailTurns > 0)
      assert.deepEqual(draw(0, print, rig.exposure(plan, m.photoSample(plan, 0, 0))), last)
      assert.deepEqual({ ...renderer.optics }, clock)
      assert.deepEqual(draw(0), last)
    }
    assert.equal(sim.forkForPhoto().remainder, sim.remainder)
  } finally {
    renderer.destroy()
    output.destroy()
    print.destroy()
    maps.destroy()
  }
})

test('spray shares four corners across six indices and keeps its winding in both views', () => {
  const device = deviceForAudit()
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const create = device.createBuffer
  const data = new Map()
  device.createBuffer = (spec) => {
    const buffer = create(spec)
    if (spec.size === 12 && spec.usage & GPUBufferUsage.INDEX) {
      const bytes = buffer.getMappedRange()
      data.set(buffer, bytes)
      buffer.getMappedRange = () => bytes
    }
    return buffer
  }
  const renderer = new m.Renderer(device, 'bgra8unorm', maps, m.preset(0))
  try {
    const indices = new Uint16Array(data.get(renderer.assets.sprite))
    assert.equal(new Set(indices).size, 4)
    const corner = [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]
    assert.deepEqual(Array.from(indices, (i) => corner[i]), corner)
  } finally {
    renderer.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('spray reuses the empty depth view in the mirror and tracks the main depth across resizes', () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({
    quality: 'High', model: 'Physical', reflection: 100, spray: 100, mist: 0,
  })
  const sampled = []
  const bind = device.createBindGroup
  device.createBindGroup = spec => {
    if (spec.layout === renderer.p.airDepth) sampled.push(spec.entries[0].resource)
    return bind(spec)
  }
  try {
    const draw = () => renderer.render(output, rig, sim, s, 0)
    draw()
    assert.equal(sampled.length, 2)
    assert.equal(sampled[0], renderer.assets.fallbackDepth)
    assert.equal(sampled[1].texture, renderer.images.depth)
    draw()
    assert.equal(sampled.length, 2)
    output.width /= 2
    draw()
    assert.equal(sampled.length, 3)
    assert.equal(sampled[2].texture, renderer.images.depth)
    assert.ok(sampled[1].texture.disposed)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('the upper teeth shed paired drops in both views, independent of whitewater spray', () => {
  const scene = m.preset(m.presets.findIndex((p) => p.name === 'The Big Drip'))
  const { s, device, maps, output, rig, sim, renderer } = setup({
    ...scene,
    reflection: 100,
    spray: 0,
    fallDelay: 0,
  })
  try {
    const log = device.log
    function draw(patch) {
      log.draws.length = log.uniforms.length = 0
      renderer.render(output, rig, sim, { ...s, ...patch }, 0)
      return log.draws.filter(([name]) => name === 'sprayVS').map((args) => args.slice(2))
    }
    const beads = [6, 8, 0, 0, 65536]
    assert.deepEqual(draw({}), [beads, beads])
    const globals = log.uniforms.find((u) => u.length === globalsLength)
    const tips = readGlobal(globals, 'fangTips')
    assert.equal(tips.filter((v, i) => i % 4 === 1 && v > 0).length, 4)
    assert.equal(readGlobal(globals, 'maskShape')[1], Math.fround(s.maskDrips))
    const mixed = draw({ spray: 100, bubbleRadius: 0.05 })
    assert.deepEqual(mixed.map(([, , , , first = 0]) => first), [0, 65536, 0, 32768, 65536])
    assert.equal(mixed[0][1], Math.floor(0.4 * mixed[2][1]))
    assert.equal(mixed[2][1], mixed[3][1])
    const withJets = draw({ spray: 100, bubbleRadius: 0.05, jetSpray: 100 })
    assert.deepEqual(withJets.map(([, , , , first = 0]) => first), [0, 65536, 65544, 0, 32768, 65536, 65544, 98312])
    assert.equal(withJets[2][1], Math.ceil(0.4 * withJets[6][1]))
    assert.equal(withJets[6][1], withJets[7][1])
    for (const patch of [{ maskDrips: 0 }, { wetness: 0 }, { flow: 0 }, { freeze: 100 }, { liquid: 'Honey' }]) {
      assert.deepEqual(draw(patch), [], JSON.stringify(patch))
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('only the fall pass writing depth replaces the coverage used at the waterline', () => {
  const { renderer, device, maps, output } = setup()
  try {
    // Clear water, water struck by the scene's rock, parted by placed rocks or in two courses, in every look.
    const kinds = ['clear', 'struck', 'parted', 'courses'].flatMap(rock => ['', 'Real', 'Surge', 'Kinds'].map(look => [rock, look]))
    const passes = kinds.flatMap(kind => [[renderer.p.falls('Curtain', ...kind), true], [renderer.p.falls('Glisten', ...kind), false]])
    assert.equal(new Set(passes.map(([pass]) => pass)).size, 32)
    for (const [pass, write] of passes) {
      assert.equal(pass.depthStencil.depthWriteEnabled, write)
      // A transparent veil crossing a bank must preserve the rock's tag
      // or the pool can draw a false patch of foam in front of the rock.
      assert.deepEqual(pass.fragment.targets[0].blend.alpha, {
        operation: 'add',
        srcFactor: write ? 'one' : 'zero',
        dstFactor: write ? 'zero' : 'one',
      })
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('a slow or partly frozen plunge weakens in place and follows the arriving pulse', () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({
    riverEnabled: false,
    flow: 13.5,
    fallDelay: 1,
    fallSmoothing: 0,
    pulse: 77,
    jetLaunch: 0,
    quality: 'Ultra',
  })
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.00001, `${a} ≉ ${b}`)
  try {
    sim.tick(s)
    for (const [fallDirection, freeze] of [[1, 0], [0.2, 40], [-0.6, 70], [0, 0], [1, 100]]) {
      const state = { ...s, flow: 4, fallDirection, freeze }
      const steps = 4
      const discharges = []
      for (let i = 0; i < steps; i++) {
        sim.tick(state)
        discharges.push(sim.transit.profile[15])
      }
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, state, steps)
      const params = device.log.uniforms[0]
      const substeps = m.solverSteps(state, params[0])
      const count = substeps * steps
      for (let i = 0; i < count; i++) {
        const offset = 64 * i
        const elapsed = (count - 1 - i) * params[1]
        const phase = sim.transit.seconds - elapsed * fallDirection - m.fallTime(state)
        const arrived = discharges[Math.floor(i / substeps)] * m.envelope(phase, state) / 10.5
        assert.ok(arrived > 0)
        close(params[offset + 5], arrived * Math.abs(fallDirection) * (1 - freeze / 100))
        close(params[offset + 10], Math.sqrt(arrived))
        close(params[offset + 11], freeze / 100)
        close(params[offset + 27], state.reach * (1 - 0.48 * Math.sqrt(freeze / 100)))
      }
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('the solver receives the split ribbon profile and the water fraction of independent jets', () => {
  const { s, sim, rig, device, maps, output, renderer } = setup({
    riverEnabled: false,
    liquid: 'Water',
    liquidB: 'Honey',
    sideJets: 0.75,
    fallGather: 20,
    fallStrength: 80,
    fallFlare: 1.25,
    fallBands: 3,
    fallGap: 29,
    fallIrregularity: 57,
    fallNotch: 140,
    fallFray: 72,
    fallTrickle: 51,
    fallTwist: 90,
    fallPleat: 0.41,
    waterfallShape: 'Natural',
  })
  try {
    for (const [options, expected] of [
      [{}, 0.75],
      [{ sideJets: 0 }, 0],
      [{ riverEnabled: true }, 0],
      [{ region: 'Power station' }, 0],
      [{ liquidMix: 50 }, 0.375],
      [{ liquidMix: 100 }, 0],
    ]) {
      const state = { ...s, ...options }
      sim.tick(state)
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, state, 1)
      const params = device.log.uniforms[0]
      const jets = params.slice(28, 36)
      const frame = device.log.uniforms.find((u) => u.length === globalsLength)
      const expectedCuts = Float32Array.from([0.57, 140 / 360, 0.72, 0.51])
      assert.deepEqual(params.slice(48, 52), expectedCuts)
      assert.deepEqual(readGlobal(frame, 'fallNotches'), Array.from(expectedCuts))
      assert.deepEqual(jets, new Float32Array([expected, 0.8, 1.25, 0.2, 3, 0.71, 0.25, 0.41]))
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('inspect at 4K uses color pixels at 4K and tag pixels at the active stage resolution', async () => {
  const { s, device, maps, output, rig, sim, renderer } = setup()
  const stage = new m.Stage()
  stage.sim = sim
  stage.camera = rig
  stage.attach(renderer)
  try {
    const mix = new m.Crossfader({ index: 0, settings: s }, 1)
    for (const position of [0.25, 0.75, 0.3, 0.95]) {
      mix.seek(position)
      const frame = mix.frame()
      stage.scrub(frame)
      const dt = 1 / 30
      stage.camera.update(output.width / output.height, frame.settings.fov, 0, frame.settings)
      stage.draw(output, frame.settings, stage.sim.advance(dt, frame.settings), dt, 0, 1)
      const probe = { x: 0.75, y: 0.75 }
      await stage.renderer.inspect(probe, output, stage.camera, frame.settings, stage.sim)
      // The 11×11 loupe stays centered on the full-size displayed pixel.
      const origin = device.log.copies.at(-1)
      assert.deepEqual(origin.map((v) => v + 5), [2880, 1620])
      const depth = stage.renderer.images.depth
      const picked = device.log.samples.at(-1).slice(0, 2)
      const expected = [Math.floor(depth.width * probe.x), Math.floor(depth.height * probe.y)]
      assert.deepEqual(
        picked,
        expected,
        'stage ' + mix.side + ' depth is ' + depth.width + 'x' + depth.height,
      )
    }
  } finally {
    stage.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})
