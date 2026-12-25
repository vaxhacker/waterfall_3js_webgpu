import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceForAudit, globalsLength, globalSpan, m, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

function close({ renderer, output, maps, device }) {
  renderer.destroy()
  output.destroy()
  maps.destroy()
  assert.equal(device.log.live, 0)
}

function rainUploads(device) {
  const rows = []
  const write = device.queue.writeBuffer
  device.queue.writeBuffer = (buffer, offset, data, start, count) => {
    if (buffer.label === 'Rain on the pool') rows.push(data.slice(start, start + count))
    write(buffer, offset, data, start, count)
  }
  return rows
}

test('rain crests use the same strikes as the water solver, pause in place and leave object wakes alone', () => {
  const state = setup({
    quality: 'High', weather: 'Rain', rain: 88, flakes: 1.3, stormClouds: 0,
    flow: 0, riverEnabled: false, timeScale: 1, freeze: 0, liquid: 'Water', routes: {},
  })
  const { renderer, output, rig, sim, device, s } = state
  const rows = rainUploads(device)
  const draw = (settings, steps = 0) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, settings, steps)
    return device.log.draws.filter(([vs]) => vs === 'rainContactVS').map(call => call.slice(2))
  }
  try {
    assert.deepEqual(draw(s), [])
    const rings = sim.rings.slice()
    const steps = m.advanceLive(sim, .05, s)
    const strikes = sim.impacts.filter(hit => hit.weather === 'Rain').reverse()
    assert.ok(strikes.length > 4)
    sim.impacts.push({ x: 0, z: 3, radius: .3, strength: 3, time: sim.time })
    assert.deepEqual(draw(s, steps), [[42, strikes.length]])
    assert.equal(sim.impacts.length, 0)
    assert.deepEqual(sim.rings, rings)
    assert.equal(renderer.p.rainContacts.depthStencil.depthWriteEnabled, false)
    assert.deepEqual(rows[0], new Float32Array(strikes.flatMap(hit => [
      hit.x, hit.z, (sim.time + sim.remainder - hit.time) / .56, hit.radius,
    ])))
    sim.paused = true
    assert.deepEqual(draw(s, m.advanceLive(sim, .1, s)), [[42, strikes.length]])
    assert.deepEqual(rows[1], rows[0])
    for (const edit of [
      { rain: 0 }, { weather: 'Clear' }, { weather: 'Snow' }, { weather: 'Blizzard' },
      { ripple: 0, spray: 0 }, { rippleSize: 0, spray: 0 }, { freeze: 94 }, { liquid: 'Oil', liquidMix: 0 },
    ]) assert.deepEqual(draw({ ...s, ...edit }), [], JSON.stringify(edit))
    assert.equal(rows.length, 2)
    renderer.clear()
    assert.deepEqual(draw(s), [])
  } finally {
    close(state)
  }
})

test('capillary history is bounded and isolated between long exposures, with distinct hail and drizzle', () => {
  const device = deviceForAudit()
  const rows = rainUploads(device)
  const bed = device.createBuffer({ size: 4096, usage: GPUBufferUsage.STORAGE })
  const live = new m.WaveGrid(device, 32, bed)
  const photo = new m.WaveGrid(device, 32, bed)
  const cmd = device.createCommandEncoder()
  const week = 604800
  const strike = { weather: 'Rain', time: week, radius: .1, strength: .3, x: 2, z: 3 }
  try {
    live.rain.record([{}, { ...strike, weather: undefined }, { ...strike, weather: 'Snow' }, { ...strike, weather: 'Blizzard' }])
    assert.equal(live.rain.prepare(device, week), 0)
    live.rain.record(Array.from({ length: 180 }, (_, x) => ({ ...strike, x, time: week + x / 1000 })))
    assert.equal(live.rain.prepare(device, week + .18), 128)
    assert.equal(rows[0][0], 179)
    assert.equal(rows[0].at(-4), 52)
    assert.ok(Math.abs(rows[0][2] - .001 / .56) < 1e-8)
    photo.rewind(cmd, live)
    live.clear(cmd)
    assert.equal(live.rain.prepare(device, week + .18), 0)
    assert.equal(photo.rain.prepare(device, week + .18), 128)
    assert.deepEqual(rows[1], rows[0])
    assert.equal(photo.rain.prepare(device, week - 1), 0)
    assert.equal(photo.rain.prepare(device, week + 1), 0)
    live.rain.record([{ ...strike, weather: 'Hail' }, { ...strike, weather: 'Drizzle' }])
    assert.equal(live.rain.prepare(device, week), 2)
    assert.deepEqual(rows[2], new Float32Array([2, 3, 0, .066, 2, 3, 0, -.1]))
  } finally {
    live.destroy()
    photo.destroy()
    bed.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('the same precipitation budget and canopy range reach every quality setting', () => {
  const state = setup({ foliage: true, leafFall: 42 })
  const { renderer, output, rig, sim, device, s } = state
  try {
    for (const quality of ['Low', 'High', 'Ultra']) {
      for (const weather of m.weatherTypes) {
        const settings = { ...s, quality, weather, rain: 53 }
        device.log.draws.length = 0
        renderer.render(output, rig, sim, settings, 0)
        const calls = device.log.draws.filter(([vs]) => vs === 'weatherVS').map((call) => call.slice(2))
        const count = m.precipitationCount(settings)
        assert.deepEqual(
          calls,
          count
            ? [
                [6, 860],
                [6, count, 0, 0, 860],
              ]
            : [[6, 860]],
        )
        assert.equal(renderer.p.weather.depthStencil.depthWriteEnabled, false)
        assert.equal(renderer.p.weather.depthStencil.depthCompare, 'less-equal')
      }
    }
  } finally {
    close(state)
  }
})

// On a local Dawn device reuse the real vertex function as a compute
// kernel. Measure the actual projected positions without including the
// occlusion, depth of field or tone curve of any one gallery landscape.
async function probe(shader, count, check, contacts = false) {
  const { gpu, globals } = nativeGpu()
  const device = await (await gpu.requestAdapter()).requestDevice()
  const { GPUBufferUsage: B, GPUMapMode: M } = globals
  const buffers = []
  function allocate(size, usage) {
    const buffer = device.createBuffer({ size, usage })
    buffers.push(buffer)
    return buffer
  }
  try {
    device.pushErrorScope('validation')
    const drop = contacts ? shader.replace(
      /@vertex fn rainContactVS[^(]*\(.*?\)->Particle/,
      'fn sampleContact(id:u32,hit:vec4f)->Particle',
    ) : shader.replace(
      /@vertex fn weatherVS[^(]*\(.*?\)->Particle/,
      'fn sampleDrop(id:u32,i:u32)->Particle',
    )
    const code = `${drop}
      @group(0) @binding(16) var<storage,read_write> samples:array<vec4f>;
      @compute @workgroup_size(64) fn inspect(@builtin(global_invocation_id) index:vec3u){
        let i=index.x;
        if(i>=arrayLength(&samples)/2u){return;}
        let v=${contacts ? 'sampleContact(i,vec4f(0.,3.,.18,.095))' : 'sampleDrop(0u,860u+i)'};
        let center=clip(v.world);
        let radius=.5*length((v.pos.xy-center.xy)*g.screen.xy)/max(.01,center.w);
        samples[2u*i]=vec4f(v.world,v.attrs.y);
        samples[2u*i+1u]=vec4f(center.xy/max(.01,center.w),center.w,radius);
      }`
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module: device.createShaderModule({ code }), entryPoint: 'inspect' },
    })
    const uniforms = allocate(globalsLength * 4, B.UNIFORM | B.COPY_DST)
    const waves = allocate(32 * 32 * 16, B.STORAGE | B.COPY_DST)
    const floor = allocate(16, B.STORAGE)
    const output = allocate(count * 32, B.STORAGE | B.COPY_SRC)
    const read = allocate(output.size, B.COPY_DST | B.MAP_READ)
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        [0, uniforms],
        [6, waves],
        [13, floor],
        [16, output],
      ].map(([binding, buffer]) => ({ binding, resource: { buffer } })),
    })
    assert.equal((await device.popErrorScope())?.message, undefined)
    await check(async (frame, level = 0) => {
      globalSpan(frame, 'detail')[0] = 32
      device.queue.writeBuffer(uniforms, 0, frame)
      const field = new Float32Array(32 * 32 * 4)
      for (let i = 0; i < field.length; i += 4) field[i] = level
      device.queue.writeBuffer(waves, 0, field)
      const cmd = device.createCommandEncoder()
      const pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.dispatchWorkgroups(Math.ceil(count / 64))
      pass.end()
      cmd.copyBufferToBuffer(output, 0, read, 0, output.size)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(M.READ)
      const result = new Float32Array(read.getMappedRange()).slice()
      read.unmap()
      assert.ok(result.every(Number.isFinite))
      return result
    })
  } finally {
    for (const buffer of buffers) buffer.destroy()
    device.destroy()
  }
}

if (process.env.CASCADE_DAWN)
  test('GPU rain contacts ride a rising waterline, separate the beads and disappear underwater', async () => {
    const state = setup({
      weather: 'Rain', rain: 75, freeze: 0, ripple: 100, spray: 100, swell: 0, flow: 0, liquid: 'Water',
      floodEnabled: true, floodPulse: 0, floodBase: 1, gravity: 9.81,
    })
    const { renderer, output, rig, sim, device, s } = state
    try {
      renderer.render(output, rig, sim, s, 0)
      const frame = device.log.uniforms.find(u => u.length === globalsLength)
      const hidden = rows => rows.every((value, i) => i % 8 !== 3 || !value)
      await probe(renderer.p.rainContacts.vertex.module.code, 42, async run => {
        const flat = await run(frame)
        const raised = await run(frame, .35)
        for (let i = 0; i < 42; i++) {
          const y = 8 * i + 1
          assert.ok(flat[y + 2] > 0)
          assert.ok(Math.abs(raised[y] - flat[y] - .35) < .0001)
          if (i < 24) assert.ok(Math.abs(flat[y] - 1.006) < .001)
          else assert.ok(flat[y] > 1.01)
        }
        globalSpan(frame, 'fx')[2] = 0
        assert.ok(hidden((await run(frame)).subarray(24 * 8)))
        globalSpan(frame, 'ice')[0] = 1
        assert.ok(hidden(await run(frame)))
        globalSpan(frame, 'ice')[0] = 0
        globalSpan(frame, 'dive')[3] = 1
        assert.ok(hidden(await run(frame)))
      }, true)
    } finally {
      close(state)
    }
  })

function visible(rows, inspect) {
  for (let i = 0; i < rows.length; i += 8) {
    if (rows[i + 3] < 0.01 || rows[i + 6] < 0.07) continue
    const u = 0.5 + 0.5 * rows[i + 4],
      v = 0.5 - 0.5 * rows[i + 5]
    if (u >= 0 && u < 1 && v >= 0 && v < 1) inspect(i, u, v)
  }
}

if (process.env.CASCADE_DAWN)
  test('GPU snow covers raised and rotated views, holds world positions at pause and meets the pool', async () => {
    const state = setup({
      weather: 'Snow',
      rain: 58,
      quality: 'Low',
      fov: 64,
      flakes: 1,
      roll: 0,
      frameRadius: 36,
      frameYaw: 24,
      framePitch: 20,
      frameY: 2,
      zoomRise: 0,
      bankGuard: 0,
      intro: 0,
      breath: 0,
      path: 'Manual',
      pattern: 'None',
      space: 'Gorge',
    })
    const { renderer, output, rig, sim, device, s } = state
    function frame(patch = {}, w = 768, h = 432) {
      const view = { ...s, ...patch }
      rig.frame(view)
      rig.update(w / h, view.fov, 0, view)
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, view, 0)
      const data = device.log.uniforms.find((u) => u.length === globalsLength)
      globalSpan(data, 'screen').set([w, h])
      return data
    }
    try {
      await probe(renderer.p.weather.vertex.module.code, m.precipitationCount(s), async (run) => {
        const wide = await run(frame())
        const up = await run(frame({ framePitch: -22, frameRadius: 15, frameY: 9, frameYaw: 64 }))
        const phone = await run(frame({ framePitch: 78, frameYaw: 196, roll: 28 }, 320, 640))
        for (const rows of [wide, up, phone]) {
          const counts = new Uint32Array(15),
            ranges = [0, 0, 0]
          visible(rows, (i, u, v) => {
            counts[Math.floor(3 * v) * 5 + Math.floor(5 * u)]++
            ranges[rows[i + 6] < 8 ? 0 : rows[i + 6] < 20 ? 1 : 2]++
            assert.ok(rows[i + 7] < 12, 'oversize flake')
          })
          assert.ok(
            counts.every((n) => n > 1),
            counts,
          )
          assert.ok(
            ranges.every((n) => n > 8),
            ranges,
          )
        }
        const moved = await run(frame({ frameX: s.frameX + 0.25 }))
        let held = 0
        visible(wide, (i) => {
          if (moved[i + 3] < 0.03 || wide[i + 3] < 0.03) return
          assert.deepEqual(moved.subarray(i, i + 3), wide.subarray(i, i + 3))
          held++
        })
        assert.ok(held > 250)
        // A nearby flake has its own circle of confusion. It should grow
        // softer, keeping its centre and integrated area as the iris opens.
        const lens = { focus: 24, followFocus: false, tiltFocus: 0, fStop: 2.8 }
        const sharp = await run(frame({ ...lens, aperture: 0 }))
        const soft = await run(frame({ ...lens, aperture: 42 }))
        let softened = 0
        visible(sharp, i => {
          if (soft[i + 7] <= 1.05 * sharp[i + 7]) return
          assert.deepEqual(soft.subarray(i, i + 3), sharp.subarray(i, i + 3))
          assert.ok(soft[i + 3] < sharp[i + 3])
          softened++
        })
        assert.ok(softened > 30)
        const water = frame({
          frameRadius: 8,
          framePitch: 0,
          frameYaw: 0,
          frameX: 0,
          frameZ: 0,
          frameY: 2.6,
          floodEnabled: true,
          floodPulse: 0,
          floodBase: 1.4,
          swell: 0,
          ripple: 100,
        })
        globalSpan(water, 'wakeSize')[0] = 0
        const flat = await run(water)
        const raised = await run(water, 0.35)
        let contacts = 0
        visible(flat, (i) => {
          if (Math.abs(flat[i]) > 11 || Math.abs(flat[i + 2]) > 11) return
          assert.ok(flat[i + 1] > 1.399)
          if (flat[i + 1] >= 1.749) return
          assert.ok(raised[i + 3] < 0.001)
          contacts++
        })
        assert.ok(contacts > 8)
        globalSpan(water, 'dive').set([1, 1.4, 0.7, 1])
        const submerged = await run(water)
        assert.ok(submerged.every((value, index) => index % 8 !== 3 || !value))

        // Keep the camera and all clocks fixed. A gust displaces the
        // valley, a fan only affects its cone, heat reduces local opacity.
        const pool = {
          frameRadius: 9,
          framePitch: 0,
          frameYaw: 0,
          frameX: 0,
          frameZ: 0,
          frameY: 2.5,
          wind: 2,
          gust: 0,
          fire: false,
          fanPower: 0,
        }
        const calm = await run(frame(pool))
        const wind = await run(frame({ ...pool, gust: 0.8 }))
        const fan = await run(frame({ ...pool, fanPower: 12, fanRadius: 2.5, fanTilt: 0 }))
        const fire = await run(frame({ ...pool, fire: true, flame: 2.9 }))
        let blown = 0,
          local = 0,
          melted = 0
        visible(calm, (i) => {
          if (wind[i + 3] && Math.abs(calm[i] - wind[i]) > 0.01) blown++
          if (fan[i + 3] && Math.abs(calm[i] - fan[i]) > 0.01) local++
          if (fire[i + 3] < calm[i + 3] * 0.8) melted++
        })
        assert.ok(blown > local && local > 8 && melted > 0, JSON.stringify({ blown, local, melted }))

        // A real AirMotion tick must agree with the projected field.
        const rain = { ...s, weather: 'Sideways rain', gust: 0, wind: 1.5, slant: -3, gravity: 9.81 }
        const before = await run(frame(rain))
        const dt = 1 / 60
        sim.airMotion.advance(rain, dt, 0, 0)
        sim.time += dt
        const after = await run(frame(rain))
        let falling = 0
        visible(before, (i) => {
          if (after[i + 3] < 0.02 || before[i + 3] < 0.02) return
          const dx = (after[i] - before[i]) / dt
          const dy = (before[i + 1] - after[i + 1]) / dt
          assert.ok(Math.abs(dx - (m.precipitationDrift(rain) + 0.28 * rain.wind)) < 0.001)
          assert.ok(dy >= 0.739 * m.precipitationSpeed(rain) && dy <= 1.331 * m.precipitationSpeed(rain))
          falling++
        })
        assert.ok(falling > 100)
      })
    } finally {
      close(state)
    }
  })
