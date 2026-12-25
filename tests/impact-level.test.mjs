import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { deviceForAudit, globalsLength, m, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const pulse = {
  ...m.defaults, basin: 24, liquid: 'Water', liquidMix: 0, flow: 20, riverEnabled: false,
  freeze: 0, fallSmoothing: 0, fallDelay: 1, pulse: 0, current: 0, whirlSpeed: 0, sideJets: 0, foamBreak: 0,
}

function arriving(s) {
  const sim = new m.Simulation()
  sim.tick({ ...s, flow: 0 })
  for (let i = 0; i < 300 && sim.transit.profile[15] < 7; i++) sim.tick(s)
  assert.ok(sim.transit.profile[15] >= 7 && sim.transit.profile[15] < 10)
  assert.equal(sim.impacts.length, 0)
  return sim
}

test('every wave substep uses the discharge arriving on its physics tick', () => {
  const device = deviceForAudit()
  const bed = device.createBuffer({ size: 256 * 256 * 4 })
  for (const [side, travel, substeps] of [[128, 2, 1], [256, 2, 2], [512, 1.5, 3], [512, 2, 4]]) {
    const grid = new m.WaveGrid(device, side, bed)
    const s = { ...pulse, gravity: 25, travel, pulse: 51 }
    assert.equal(m.solverSteps(s, side), substeps)
    const sim = arriving(s)
    const expected = []
    // Cross a history wrap, then queue a full twenty-four-tick frame.
    for (let i = 0; i < 240; i++) sim.tick(s)
    for (let i = 0; i < 24; i++) {
      const settings = { ...s, flow: (7 * i) % 24, fallDelay: i % 3 / 2 }
      sim.tick(settings)
      const feed = settings.flow
      const q = feed + (sim.transit.profile[15] - feed) * settings.fallDelay
      for (let j = 1; j <= substeps; j++) {
        const phase = sim.transit.seconds - (1 - j / substeps) * m.STEP - m.fallTime(s)
        expected.push(q * m.envelope(phase, s) / 10.5)
      }
    }
    grid.advance(device.createCommandEncoder(), sim, s, 24)
    const data = device.log.uniforms.at(-1)
    assert.equal(data.length, expected.length * 64)
    for (const [i, value] of expected.entries()) {
      const message = `${side}² with ${substeps} substeps, dispatch ${i}`
      assert.ok(Math.abs(data[i * 64 + 5] - value) < 1e-6, message)
      assert.ok(Math.abs(data[i * 64 + 10] - Math.sqrt(value)) < 1e-6, message)
    }
    // A resumed snapshot has no pending GPU ticks. In particular, the
    // last live batch must not be replayed into a replacement scene.
    sim.transit.restore({ seconds: 0, cycles: 0, profile: Array(16).fill(10.5) })
    grid.advance(device.createCommandEncoder(), sim, { ...s, pulse: 0 }, 4)
    const restored = device.log.uniforms.at(-1)
    for (let i = 0; i < substeps * 4; i++) assert.equal(restored[i * 64 + 5], 1)
    grid.destroy()
  }
  bed.destroy()
  assert.equal(device.log.live, 0)
})

test('the part of a surge that misses the rocks at Victoria still hits the pool', () => {
  const s = { ...m.preset(m.presets.findIndex(p => p.name === 'Victoria Falls')),
    realSurges: 1, surgeKind: 'Tongues', surgePattern: '', fallDirection: 1 }
  const sim = new m.Simulation()
  sim.terrain = m.prepare(s).terrain
  sim.sendSurge(.55, 1.2, s)
  const flight = Math.ceil(m.airTime(s) / m.STEP)
  for (let tick = 1; tick < flight; tick++) sim.tick(s)
  assert.equal(sim.surgeLandings.length, 0)
  sim.tick(s)
  assert.equal(sim.surgeLandings.length, 1)
  const [hit] = sim.surgeLandings
  assert.equal(hit.time, sim.time)
  assert.ok(hit.strength > .15 && hit.x > 1.75, 'the right channel carries more than a thin fringe')
  assert.ok(sim.terrain.at(hit.x, hit.z) <= 0)
  const photo = sim.forkForPhoto()
  photo.clear()
  sim.tick(s)
  assert.equal(sim.surgeLandings[0], hit)
  assert.equal(photo.surgeLandings.length, 0)
})

test('hand and Stacks pushes share a flight through pause and reverse', () => {
  const s = { ...pulse, look: 'Photorealistic', realHeight: 60, realSurges: 1, realPace: 1,
    fallDirection: 1, surgePattern: '-55:0', surgeRound: 12, surgeKind: 'Tongues' }
  const sim = new m.Simulation()
  sim.sendSurge(.55, 1, s)
  const run = (ticks, direction) => {
    const state = { ...s, fallDirection: direction }
    for (let i = 0; i < ticks; i++) sim.tick(state)
  }
  const flight = Math.ceil(m.airTime(s) / m.STEP)
  run(90, 1)
  run(60, 0)
  run(40, -1)
  run(flight - 51, 1)
  assert.deepEqual(sim.surgeLandings, [])
  run(1, 1)
  assert.deepEqual(sim.surgeLandings.map(p => p.across).sort((a, b) => a - b), [-.55, .55])
  run(24, 1)
  assert.equal(sim.surgeLandings.length, 2)
  run(600, 1)
  assert.equal(sim.surgeLandings.length, 0)
})

if (process.env.CASCADE_DAWN)
  test('GPU impacts displace water without draining the pool', async (t) => {
    const { gpu, globals } = nativeGpu()
    const device = await (await gpu.requestAdapter()).requestDevice()
    const saved = { GPUBufferUsage: globalThis.GPUBufferUsage, GPUShaderStage: globalThis.GPUShaderStage }
    const B = globals.GPUBufferUsage
    const n = 96
    const center = (n * n + n) / 2
    const s = { ...m.preset(m.presets.findIndex((p) => p.name === 'Nothing but Rings')), ball: 'Ball' }
    const spacing = s.basin / n
    try {
      Object.assign(globalThis, { GPUBufferUsage: B, GPUShaderStage: globals.GPUShaderStage })
      device.pushErrorScope('validation')
      const bed = device.createBuffer({ size: 256 * 256 * 4, usage: B.STORAGE | B.COPY_DST })
      const read = device.createBuffer({ size: 512 * 512 * 16, usage: B.MAP_READ | B.COPY_DST })
      const grid = new m.WaveGrid(device, n, bed)
      function step(sim, steps, reset, settings = s, target = grid) {
        const cmd = device.createCommandEncoder()
        if (reset) target.clear(cmd)
        target.advance(cmd, sim, settings, steps)
        device.queue.submit([cmd.finish()])
      }
      async function measure(tolerance, target = grid) {
        const bytes = target.n * target.n * 16
        const cmd = device.createCommandEncoder()
        cmd.copyBufferToBuffer(target.current, 0, read, 0, bytes)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(globals.GPUMapMode.READ, 0, bytes)
        const cells = new Float32Array(read.getMappedRange(0, bytes)).slice()
        read.unmap()
        assert.ok(cells.every(Number.isFinite))
        let sum = 0,
          water = 0,
          high = 0,
          low = 0
        for (let i = 0; i < cells.length; i += 4) {
          if (cells[i + 2] < 0) continue // Land has a negative foam sentinel.
          sum += cells[i]
          water++
          high = Math.max(high, cells[i])
          low = Math.min(low, cells[i])
        }
        const mean = sum / water
        assert.ok(Math.abs(mean) < tolerance, `mean water height ${mean * 1000} mm`)
        return { cells, high, low }
      }

      // Sample the first tick, before the ring travels. Only the outer edge
      // has spatially varying damping that can bias the mean on this tick.
      for (const { name, edge, bank, rain } of [
        { name: 'centered strike' },
        { name: 'small raindrop between four cells', rain: true },
        { name: 'strike on a closed edge', edge: true },
        { name: 'strike one cell from a solid bank', bank: true },
      ]) {
        await t.test(name, async () => {
          const heights = new Float32Array(256 * 256).fill(-1)
          if (bank) heights.fill(1, 129 * 256)
          device.queue.writeBuffer(bed, 0, heights)
          const sim = new m.Simulation()
          sim.time = m.STEP
          sim.impacts.push(
            rain
              ? { x: spacing / 2, z: spacing / 2, radius: 0.095, strength: 0.27 }
              : { x: edge ? -s.basin / 2 : 0, z: 0, radius: 0.35, strength: 1.25 },
          )
          step(sim, 1, true)
          const { cells, high } = await measure(edge ? 5e-8 : 1e-9)
          if (bank) {
            const rock = 4 * (center + n)
            assert.equal(cells[rock + 2], -1)
            assert.equal(cells[rock], 0)
          }
          if (edge) assert.equal(cells[4 * (center + n / 2 - 1)], 0, 'opposite edge stays still')
          const hit = 4 * (edge ? center - n / 2 : center)
          const depth = rain ? 0.0001 : 0.005
          assert.ok(cells[hit] < -depth, `impact depth ${-cells[hit]} m`)
          assert.ok(high > depth / 10, `raised rim ${high} m`)
          assert.ok(cells[hit + 2] > 0, 'impact generated foam')
        })
      }

      await t.test('impact timing and continuous outlets survive display frame grouping', async () => {
        device.queue.writeBuffer(bed, 0, new Float32Array(256 * 256).fill(-1))
        const settings = {
          ...m.defaults, liquid: 'Water', liquidMix: 0, flow: 0, fallDelay: 0, freeze: 0, current: 2,
          foamLife: 3, foamDrain: .62, basin: 24, riverEnabled: false, foamDrift: 1, whirlSpeed: 0,
          foamBreak: 0, sideJets: 0, foamBurst: 1,
        }
        const run = async (batches, ticks, outlets) => {
          const sim = new m.Simulation()
          let end = 0
          for (const k of batches) {
            const start = end
            end += k
            sim.time = end * m.STEP
            // Intentionally supply contacts out of order. A call just before
            // dispatch that omits its time belongs to the latest fixed tick.
            for (const tick of ticks)
              if (tick > start && tick <= end) sim.impacts.push({
                x: tick === 4 ? 0 : tick - 2, z: 0, radius: .21, strength: 1.25,
                time: tick === 4 ? undefined : tick * m.STEP,
              })
            step(sim, k, start === 0, { ...settings, outfallCount: outlets, outfallFlow: 1.5 })
            assert.equal(sim.impacts.length, 0)
          }
          const { cells } = await measure(.00001)
          assert.ok(cells[4 * center] < -.001 && cells[4 * center + 2] > 0)
          return cells
        }
        for (const [ticks, outlets] of [[[4], 0], [[4, 2, 1], 0], [[4, 3, 1], 8]]) {
          const reference = await run([1, 1, 1, 1], ticks, outlets)
          if (outlets) {
            // Matching two grids without any outlet pressure would pass
            // the timing check. Compare with the identical strikes alone.
            const closed = await run([1, 1, 1, 1], ticks, 0)
            // Four pairs in the default channel. Their y=0 crossings
            // are near x = -3.4 and 2 m, four cells per metre.
            for (let jet = 0; jet < outlets; jet++) {
              const x = jet % 2 ? 2 : -3.4
              const z = -0.27 + Math.floor(jet / 2) * 2.18
              const at = 4 * (center + n * Math.round(z / 0.25) + Math.round(x / 0.25))
              assert.ok(reference[at] < closed[at] - 0.0005, `outlet ${jet} pressure`)
              assert.ok(reference[at + 2] > closed[at + 2] + 0.01, `outlet ${jet} foam`)
            }
          }
          for (const batches of [[4], [2, 2], [3, 1], [1, 3]]) {
            const actual = await run(batches, ticks, outlets)
            for (let i = 0; i < actual.length; i++) {
              assert.equal(actual[i], reference[i], `batches ${batches} outlet count ${outlets} sample ${i}`)
            }
          }
        }
      })

      await t.test('a sent surge only displaces the surface and feeds foam after landing', async () => {
        device.queue.writeBuffer(bed, 0, new Float32Array(256 * 256).fill(-1))
        const water = { ...pulse, look: 'Photorealistic', realHeight: 60, realSurges: 1, realPace: 1,
          flow: 10.5, fallDirection: 1, surgeKind: 'Tongues', surgePattern: '', foamBurst: 1, foamFeed: .5 }
        const flight = Math.ceil(m.airTime(water) / m.STEP)
        const run = async (send, batch) => {
          const sim = new m.Simulation()
          if (send) sim.sendSurge(.55, 1.2, water)
          for (let i = 0; i < flight - 5; i++) sim.tick(water)
          const frames = []
          for (let tick = 0; tick < 24; tick += batch) {
            for (let i = 0; i < batch; i++) sim.tick(water)
            step(sim, batch, tick === 0, water)
            if ((tick + batch) % 4 === 0) frames.push((await measure(.01)).cells)
          }
          return frames
        }
        const plain = await run(false, 4), sent = await run(true, 4)
        assert.deepEqual(sent[0], plain[0], 'one tick before the crossing')
        assert.deepEqual(sent, await run(true, 2), 'same fields at 30 and 60 fps')
        const affected = (channel, min) => sent.at(-1).some((v, i) =>
          i % 4 === channel && Math.abs(v - plain.at(-1)[i]) > min)
        assert.ok(affected(0, .01), 'surface height')
        assert.ok(affected(2, .05), 'foam')
      })

      await t.test('a rising waterfall pulse reaches the same height, speed and foam across display rates', async () => {
        device.queue.writeBuffer(bed, 0, new Float32Array(256 * 256).fill(-1))
        const run = async (target, settings, batches) => {
          const sim = arriving(settings)
          let first = true
          const initial = sim.transit.profile[15]
          for (const k of batches) {
            for (let i = 0; i < k; i++) sim.tick(settings)
            step(sim, k, first, settings, target)
            first = false
          }
          assert.ok(sim.transit.profile[15] > initial + 1)
          const { cells, high } = await measure(0.001, target)
          assert.ok(high > 0.001, `pulse must displace the surface on ${target.n}², got ${high} m`)
          assert.ok(cells.some((v, i) => i % 4 === 2 && v > 0.1), 'pulse must entrain air')
          return cells
        }
        for (const [side, settings] of [
          [96, pulse],
          [256, { ...pulse, gravity: 25, travel: 2 }],
          [512, { ...pulse, gravity: 25, travel: 1.5 }],
          [512, { ...pulse, gravity: 25, travel: 2 }],
        ]) {
          const target = new m.WaveGrid(device, side, bed)
          const reference = await run(target, settings, [1, 1, 1, 1])
          for (const batches of [[4], [2, 2], [3, 1], [1, 3]]) {
            const actual = await run(target, settings, batches)
            const mismatch = actual.findIndex((value, i) => value !== reference[i])
            assert.equal(mismatch, -1, `${side}² batches ${batches}, first mismatch at sample ${mismatch}`)
          }
          target.destroy()
        }
        for (const patch of [{ flow: 0 }, { fallDirection: 0 }, { freeze: 100 }]) {
          const sim = new m.Simulation()
          const state = { ...pulse, ...patch }
          for (let tick = 0; tick < 4; tick++) sim.tick(state)
          step(sim, 4, true, state)
          const { cells } = await measure(1e-9)
          assert.ok(cells.every((v, i) => i % 4 === 3 || v === 0), JSON.stringify(patch))
        }
      })

      // Short version of docs/reviews/IMPACT-LEVEL.md with the preset's
      // actual terrain, drizzle, automatic skips and 30 Hz display cadence.
      await t.test('repeated Ball drops in Nothing but Rings', async () => {
        const sim = new m.Simulation()
        sim.terrain = m.landscapes.read(s).terrain
        device.queue.writeBuffer(bed, 0, sim.terrain.heights)
        let strikes = 0
        for (let frame = 0; frame < 150; frame++) {
          const k = (frame - 12) / 6
          if (Number.isInteger(k) && k >= 0 && k < 15)
            sim.float(new Vector3(0.45 * Math.sin(2.3 * k), 0, 3.25 + 0.38 * Math.cos(3.1 * k)), s)
          const steps = sim.advance(1 / 30, s)
          strikes += sim.impacts.filter((hit) => hit.radius > s.radius && hit.strength > 1).length
          step(sim, steps, frame === 0)
        }
        assert.ok(strikes >= 10, `only ${strikes} strong ball impacts`)
        const { high, low } = await measure(0.0001)
        assert.ok(high > 0.001 && low < -0.001, `wave range ${low} to ${high} m`)
      })
      const err = await device.popErrorScope()
      assert.equal(err, null, err?.message)
    } finally {
      Object.assign(globalThis, saved)
      device.destroy()
    }
  })

// Exercise the shipped spray function with the renderer's actual uniform buffer.
// The two droplets keep their launch phases as the clock changes speed.
if (process.env.CASCADE_DAWN)
  test('a change of fall speed cannot move a surge onto spray already in flight', async () => {
    const { gpu, globals } = nativeGpu()
    const B = globals.GPUBufferUsage
    const device = await (await gpu.requestAdapter()).requestDevice()
    const { renderer, rig, sim, s, device: audit, maps, output } = setup({
      ...m.preset(m.presets.findIndex(p => p.name === 'Skógafoss')),
      realSurges: 1, surgeKind: 'Tongues', surgePattern: '', fallDirection: 1,
    })
    try {
      const code = renderer.p.spray.vertex.module.code + `
        @group(0) @binding(16) var<storage,read_write> probe:vec4f;
        @compute @workgroup_size(1) fn checkLaunch(){
          let at=probe.zw;
          let delay=probe.xy;
          let shift=.012;
          probe=vec4f(landingSpray(at,delay.x,0.),landingSpray(at,delay.y,0.),
            landingSpray(at,delay.y+shift/g.physics.z,shift),landingSpray(at+vec2f(2.),delay.y,0.));
        }`
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'checkLaunch' },
      })
      const frame = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
      const probe = device.createBuffer({ size: 16, usage: B.STORAGE | B.COPY_DST | B.COPY_SRC })
      const read = device.createBuffer({ size: 16, usage: B.MAP_READ | B.COPY_DST })
      const group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: frame } }, { binding: 16, resource: { buffer: probe } }],
      })
      sim.sendSurge(-.55, 1.5, s)
      for (let i = 0; i < Math.ceil(m.airTime(s) / m.STEP); i++) sim.tick(s)
      const [hit] = sim.surgeLandings
      assert.ok(hit)
      const clock = state => sim.transit.paceUniforms(state, sim.time, m.fallTime(state), sim.remainder)[1]
      const impact = clock(s), flight = m.fallTime(s)
      const check = async (state, label) => {
        audit.log.uniforms.length = 0
        renderer.render(output, rig, sim, state, 0)
        device.queue.writeBuffer(frame, 0, audit.log.uniforms.find(u => u.length === globalsLength))
        // Born 40 ms before contact, and 65 ms after, in the middle of the burst.
        const elapsed = clock(state) - impact
        device.queue.writeBuffer(probe, 0, new Float32Array([elapsed + .04 / flight, elapsed - .065 / flight, hit.x, hit.z]))
        const cmd = device.createCommandEncoder()
        const pass = cmd.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(1)
        pass.end()
        cmd.copyBufferToBuffer(probe, 0, read, 0, 16)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(globals.GPUMapMode.READ)
        const actual = Array.from(new Float32Array(read.getMappedRange()))
        read.unmap()
        const peak = Math.fround(hit.strength)
        assert.deepEqual(actual, [0, peak, peak, 0], label)
      }
      for (let i = 0; i < 16; i++) sim.tick(s)
      await check(s, 'steady speed')
      await check({ ...s, fallDirection: 2 }, 'double speed')
      await check({ ...s, fallDirection: .25 }, 'quarter speed')
      await check({ ...s, fallDirection: 0 }, 'held')
      await check({ ...s, fallDirection: -1 }, 'reverse at the same instant')
      await check({ ...s, gravity: 25 }, 'different flight duration')
      const faster = { ...s, fallDirection: 2, gravity: 15 }
      for (let i = 0; i < 9; i++) sim.tick(faster)
      await check(faster, 'elapsed at the new speed')

      // Replay this contact with a second one arriving three ticks of splash
      // travel later. The newer, slower burst has ended at our launch phase,
      // so stopping the search there would miss the older burst.
      sim.clear()
      sim.sendSurge(-.55, 1.5, s)
      for (let i = 0; i < Math.ceil(m.airTime(s) / m.STEP); i++) {
        if (i === 3) sim.sendSurge(.55, .6, s)
        sim.tick(s)
      }
      assert.deepEqual(sim.surgeLandings, [hit])
      for (let i = 0; i < 20; i++) {
        const slowing = i >= 2 && sim.surgeLandings.length === 1
        sim.tick(slowing ? { ...s, fallDirection: .1 } : s)
      }
      assert.equal(sim.surgeLandings.length, 2)
      await check(s, 'older contact in the second slot')
    } finally {
      renderer.destroy()
      maps.destroy()
      output.destroy()
      device.destroy()
    }
  })
