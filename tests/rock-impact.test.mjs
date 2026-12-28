import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { Triangle, Vector3 } from 'three'
import { ledgeDistances } from './ledge-distances.mjs'
import { globalsLength, globalSpan, m, readGlobal, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const trickle = { flow: 1.4, reach: 1.1, pulse: 0, quality: 'Ultra', reflection: 100, fallDirection: 1 }
const draw = (ctx, settings, steps = 1) => {
  const { renderer, output, device, rig, sim } = ctx
  device.log.draws.length = device.log.uniforms.length = 0
  renderer.render(output, rig, sim, settings, steps)
  const frames = device.log.uniforms.filter((u) => u.length === globalsLength)
  const land = readGlobal(frames[0], 'rockLand')
  const trace = readGlobal(frames[0], 'rockTrace')
  assert.ok(land.every(Number.isFinite) && trace.every(Number.isFinite))
  return { frames, land, trace }
}
function cleanup({ renderer, maps, output }) {
  renderer.destroy()
  output.destroy()
  maps.destroy()
}

test('free outlets share one delayed rock landing with the waves, both cameras and every basin size', () => {
  // These strike coordinates describe fully separated side jets. The
  // opening scene now gathers them before they reach the bank.
  const ctx = setup({ ...trickle, fallGather: 0 })
  const { s, device, renderer } = ctx
  try {
    let reference
    for (const basin of [33, 24, 60]) {
      const { land, trace, frames } = draw(ctx, { ...s, basin }, 2)
      assert.equal(frames.length, 2)
      assert.deepEqual(readGlobal(frames[1], 'rockTrace'), trace)
      for (const shot of frames) assert.deepEqual(readGlobal(shot, 'rockLand'), land)
      const params = device.log.uniforms[0]
      for (let i = 0; i < params.length; i += 64) assert.deepEqual(Array.from(params.slice(i + 52, i + 64)), land)
      // The path is the same on every grid. A pressure center on a dry cell
      // of this one moves to the wet cell beside it.
      const cell = renderer.terrain.spacing
      reference ??= { land, trace, cell }
      assert.deepEqual(trace, reference.trace)
      for (const [i, v] of land.entries()) {
        const reach = i % 4 < 2 ? Math.max(cell, reference.cell) + 1e-6 : 0
        assert.ok(Math.abs(v - reference.land[i]) <= reach, `basin ${basin} land ${i}`)
      }
      for (let i = 0; i < 2; i++) {
        const [x, z, captured, impulse] = land.slice(4 * i)
        assert.ok(captured > .98 && captured <= 1)
        assert.ok(impulse > 0 && impulse < captured * s.flow / 10.5)
        assert.ok(renderer.terrain.at(x, z) <= 0, 'the new pressure reaches a wet cell')
        const lane = 24 * (5 * i + 2)
        const [X, Y, Z, t] = trace.slice(lane)
        assert.ok(Math.abs(X - [-3.74, 1.94][i]) < .17 && Math.abs(Y - [2.91, 1.4][i]) < .15)
        assert.ok(t > .65 && t < .92 && trace[lane + 11] > .07)
        assert.ok(trace[lane + 22] > Z + .59 && Math.abs(trace[lane + 21]) < 1e-4)
      }
      // A change in throw must reuse both the bank and its projection.
      const terrain = renderer.terrain
      // At the new Sanctuary spacing both strikes move inward and still
      // send their pressure to water on each grid.
      const gathered = draw(ctx, { ...s, basin, fallGather: 9 })
      for (let i = 0; i < 2; i++) {
        const lane = 24 * (5 * i + 2)
        const [x, z, captured, impulse] = gathered.land.slice(4 * i)
        assert.ok(Math.abs(gathered.trace[lane]) < Math.abs(trace[lane]))
        assert.ok(captured > .98 && captured <= 1 && impulse > 0)
        assert.ok(renderer.terrain.at(x, z) <= 0)
      }
      // The two curtains have different pitch. At each grazing reach only
      // the outermost lane strikes the shoulder. Both clear it at 1.78.
      for (const [fallGap, fallPleat, reach] of [[-35, .1, 1.4], [-34, .04, 1.42]]) {
        const jet = { ...s, basin, flow: 24, fallGap, fallPleat }
        const graze = draw(ctx, { ...jet, reach })
        assert.ok(graze.land[2] > 0 && graze.land[2] <= .125 && graze.trace[7] > 0)
        assert.ok(draw(ctx, { ...jet, reach: 1.78 }).land.every(v => !v))
      }
      assert.strictEqual(renderer.terrain, terrain)
    }
    assert.ok(m.landscapes.read(s, true).terrain.face, 'a stream follows the rock in a small picture too')
  } finally {
    cleanup(ctx)
  }
})

test('rock diversion obeys the water and magma share, direction, type of fall and ground', () => {
  const ctx = setup(trickle)
  const { s } = ctx
  try {
    const full = draw(ctx, s).land
    for (const patch of [
      { riverEnabled: true }, { region: 'Power station' },
      { freeze: 100 }, { liquid: 'Honey' }, { liquid: 'Liquid metal' }, { space: 'Orbit' },
      { hardFloor: true }, { flow: 0 }, { fallDirection: -1 }, { fallDirection: 0 },
      { sideJets: 0 }, { fallGather: 100 }, { waterfallShape: 'Multnomah' },
    ]) {
      const { land, trace } = draw(ctx, { ...s, ...patch })
      assert.ok(land.every(v => !v) && trace.every(v => !v), JSON.stringify(patch))
    }
    const half = draw(ctx, { ...s, liquidB: 'Oil', liquidMix: 50 }).land
    assert.equal(half[2], full[2] / 2)
    assert.equal(half[6], full[6] / 2)
    assert.deepEqual(draw(ctx, { ...s, inverted: true, roll: 37 }).land, full)
    const gravity = draw(ctx, { ...s, gravity: 1.62, jetLaunch: 50 })
    assert.ok(gravity.land[2] + gravity.land[6] > 0)
    const off = draw(ctx, { ...s, mist: 0, spray: 0, reflection: 0 }).land
    assert.deepEqual(off, full)
  } finally {
    cleanup(ctx)
  }
})

test('Black Transit routes both molten curtains down the bank into the pool, including blended lava', () => {
  const ctx = setup(regressionScene(m, 'Black Transit'))
  const { s, renderer } = ctx
  try {
    assert.equal(s.liquid, 'Magma')
    const { land, trace } = draw(ctx, s)
    for (const bank of [0, 1]) {
      const [x, z, captured, pressure] = land.slice(bank * 4)
      assert.equal(captured, 1)
      assert.ok(pressure > 0)
      assert.ok(renderer.terrain.at(x, z) <= 0, 'a diverted jet must land in the basin')
      const start = 24 * 5 * bank
      const end = start + 4 * 24
      const left = trace[start + 20] - trace[start]
      const right = trace[end + 20] - trace[end]
      assert.ok(left < -.12 && right > .10 && right - left > .5, 'lava must split around each shoulder')
      for (let lane = 0; lane < 5; lane++) {
        const i = 24 * (5 * bank + lane)
        assert.equal(trace[i + 7], 1, 'do not discard a blocked lane')
        assert.ok(trace[i + 3] > .35 && trace[i + 3] < 1)
        assert.ok(trace[i + 11] > 0 && trace[i + 22] > trace[i + 2])
        assert.ok(renderer.terrain.at(trace[i + 20], trace[i + 22]) <= 0)
      }
    }
    for (const basin of [24, 60]) assert.deepEqual(draw(ctx, { ...s, basin }).trace, trace)
    for (const patch of [
      { liquid: 'Oil', liquidB: 'Magma', liquidMix: 100 },
      { liquid: 'Water', liquidB: 'Magma', liquidMix: 35 },
      { liquid: 'Water', liquidC: 'Magma', mixDoseC: 50, liquidD: 'Magma', mixDoseD: 50 },
    ]) assert.deepEqual(draw(ctx, { ...s, ...patch }).land, land)
    for (const patch of [{ sideJets: 0 }, { liquid: 'Oil' }, { freeze: 100 }]) {
      const closed = draw(ctx, { ...s, ...patch })
      assert.ok(closed.land.every(n => !n) && closed.trace.every(n => !n))
    }
  } finally {
    cleanup(ctx)
  }
})

test('water divides around a shoulder without folding the inner strands over the outer ones', () => {
  for (const name of ['Emerald Falls', 'Last Light', 'Wind Through Reeds', 'Runway beneath the Tide']) {
    const ctx = setup(regressionScene(m, name))
    try {
      const { trace } = draw(ctx, ctx.s)
      for (const bank of [0, 1]) {
        const start = 5 * bank * 24, end = start + 4 * 24
        const spread = trace[end + 20] - trace[start + 20] - (trace[end] - trace[start])
        assert.ok(spread > .25, `${name}, bank ${bank} spreads ${spread}`)
        for (let i = start + 24; i <= end; i += 24) {
          if (!trace[i + 7] || !trace[i - 24 + 7]) continue
          for (let k = 0; k < 24; k += 4)
            assert.ok(trace[i + k] > trace[i + k - 24], `${name}, bank ${bank} crossed at ${k / 4}`)
        }
      }
    } finally {
      cleanup(ctx)
    }
  }
})

test('a side stream on rock comes down to the pool and never climbs out of a gap', () => {
  // Lanes over each bank. They used to stop at the first rock here, or to climb the next one.
  const lanes = { 'Neon Negative': [5, 5], 'Double Exposure': [5, 5], 'The Listening Tube': [5, 5], 'Solar Disc': [4, 5] }
  for (const [name, wet] of Object.entries(lanes)) {
    const ctx = setup(regressionScene(m, name))
    try {
      const { trace } = draw(ctx, ctx.s)
      for (const bank of [0, 1]) {
        const routes = [0, 1, 2, 3, 4].map(lane => trace.slice(24 * (5 * bank + lane)).slice(0, 24)).filter(route => route[7] > 0)
        assert.equal(routes.length, wet[bank], `${name}, bank ${bank}`)
        for (const route of routes) {
          let low = Infinity
          for (let k = 0; k < 6; k++) {
            const y = route[4 * k + 1]
            assert.ok(y <= low + .27, `${name} climbs from ${low} to ${y}`)
            low = Math.min(low, y)
          }
          assert.ok(Math.abs(low) < 1e-4, `${name} ends at ${low}`)
        }
      }
    } finally {
      cleanup(ctx)
    }
  }
})

test('Emerald Falls seats the left ribbon in Retro and holds contact across render budgets and texture styles', () => {
  const index = m.presets.findIndex((scene) => scene.name === 'Emerald Falls')
  const ctx = setup(m.preset(index))
  try {
    const { s, renderer } = ctx
    assert.equal(s.look, 'Retro')
    const base = draw(ctx, s)
    assert.ok(base.land[2] > 0.75 && base.land[3] > 0)
    assert.ok(base.land[6] > 0.9 && base.land[7] > 0)
    const terrain = renderer.terrain
    for (const slot of [0, 1]) {
      const mid = (slot * 5 + 2) * 24
      const [x, y, z, time] = base.trace.slice(mid)
      assert.ok(y > 0.9 && y < 3.6 && time > 0.5 && time < 1)
      assert.ok(Math.abs(x - [-3.86, 1.63][slot]) < 0.7)
      assert.ok(base.trace[mid + 7] > 0.95 && base.trace[mid + 11] > 0)
      assert.ok(base.trace[mid + 22] > z + 0.6)
      assert.ok(terrain.at(base.land[4 * slot], base.land[4 * slot + 1]) <= 0)
    }
    for (const [look, quality] of [
      ['Retro', 'Low'], ['Film', 'High'], ['Photorealistic', 'Low'], ['Ultra photorealistic', 'Ultra'],
    ]) {
      const other = draw(ctx, { ...s, look, quality })
      assert.deepEqual(other.land, base.land)
      assert.deepEqual(other.trace, base.trace)
      assert.equal(terrain, renderer.terrain)
    }
  } finally {
    cleanup(ctx)
  }
})

test('pressure from a split jet clears the shore across the throw controls', () => {
  const ctx = setup(trickle)
  const { s, renderer, sim } = ctx
  try {
    draw(ctx, s)
    const { terrain, impact } = renderer
    const counts = [0, 0, 0]
    for (const flow of [.08, .45, 1.4, 2.8, 6.7, 10.5, 13.6, 16, 24]) {
      const current = { ...s, flow }
      sim.transit.clear()
      sim.tick(current)
      for (let i = 30; i <= 200; i++) {
        current.reach = i / 100
        impact.update(current, terrain, sim.transit, sim.transit.seconds)
        for (let slot = 0; slot < 3; slot++) {
          const [x, z, captured, power] = impact.land.subarray(4 * slot)
          assert.ok(captured >= 0 && captured <= 1 && power >= 0 && power <= captured * flow / 10.5)
          if (captured === 0) continue
          counts[slot]++
          assert.ok(power > 0 && terrain.at(x, z) <= 0, JSON.stringify({ flow, reach: current.reach, slot, x, z }))
        }
      }
    }
    assert.ok(counts.every(n => n > 0 && n < 9 * 171))
  } finally {
    cleanup(ctx)
  }
})

test('after cutoff the last diverted parcel outlives the main jet, survives save and drains', () => {
  const ctx = setup({ ...trickle, fallSmoothing: 0, fallDelay: 1 })
  const { s, sim, rig, device } = ctx
  const dry = { ...s, flow: 0 }
  try {
    sim.tick(s)
    const original = draw(ctx, s).land
    sim.tick(dry)
    assert.deepEqual(draw(ctx, dry).land, original)
    assert.ok(draw(ctx, { ...dry, fallDelay: 0 }).land.every(x => !x))
    while (sim.time < 1.52 * m.fallTime(s)) sim.tick(dry)
    const residual = draw(ctx, dry).land
    assert.ok(sim.transit.profile[15] < .003 && residual[7] > .02 && residual[7] < original[7])
    const saved = m.sceneJSON(dry, rig, sim, 0)
    const copy = new m.Simulation()
    m.restoreScene(saved, new m.CameraRig(), copy)
    assert.deepEqual(copy.transit.snapshot(), sim.transit.snapshot())
    const legacy = JSON.parse(saved)
    legacy.physics.transit.runoff[5] = -1
    assert.throws(() => m.restoreScene(JSON.stringify(legacy), new m.CameraRig(), copy))
    delete legacy.physics.transit.runoff
    m.restoreScene(JSON.stringify(legacy), new m.CameraRig(), copy)
    assert.ok(copy.transit.runoff.every(v => v === copy.transit.profile[15]))
    while (sim.time < 4 * m.fallTime(s)) sim.tick(dry)
    assert.ok(draw(ctx, dry).land.every(v => !v))
    assert.ok(!device.log.draws.some(([name]) => name === 'fallsVS' || name === 'sprayVS'))
  } finally {
    cleanup(ctx)
  }
})

test('Last Light follows the projecting ridge between two wet lanes without extending a dry lane', () => {
  const ctx = setup({ ...regressionScene(m, 'Last Light'), quality: 'High' })
  try {
    const { trace } = draw(ctx, ctx.s)
    const face = ctx.renderer.terrain.face
    let rise = 0
    for (let lane = 0; lane < 4; lane++) {
      const left = 24 * lane, right = left + 24
      for (let k = 1; k <= 3; k++) {
        const height = trace[left + 11 + 4 * k]
        assert.ok(trace[left + 7] && trace[right + 7])
        const point = new Vector3().fromArray(trace, left).lerp(new Vector3().fromArray(trace, right), k / 4)
        const { x, y, z } = point
        const ridge = m.faceHeight(face, x, z - y)
        assert.ok(height >= 0 && height <= .261)
        assert.ok(y + height >= ridge - .003)
        rise = Math.max(rise, height)
      }
    }
    assert.ok(rise > .15)
    const partial = draw(ctx, { ...ctx.s, reach: 1.31 }).trace
    const edge = 3 * 24
    assert.ok(partial[edge + 7] > 0 && partial[edge + 31] === 0)
    for (let k = 1; k <= 3; k++) assert.equal(partial[edge + 11 + k * 4], 0)
    // The spare channels must reset when a lane runs dry.
    assert.ok(draw(ctx, { ...ctx.s, sideJets: 0 }).trace.every(v => v === 0))
  } finally {
    cleanup(ctx)
  }
})

// Follow the real tessellation at the point of contact. The stored path alone
// cannot detect a sheet that cuts into the stone between two wet paths.
async function checkContactMotion(measure) {
  for (const [title, side] of [
    ['Last Light', 0], ['Wind Through Reeds', 0], ['Emerald Falls', 0], ['Black Transit', 0], ['Black Transit', 1],
  ]) {
    const ctx = setup({ ...regressionScene(m, title), quality: 'High' })
    const { s, renderer, sim, rig } = ctx
    const detector = new m.Sidechain(() => undefined)
    const keys = new Set()
    const span = m.sheetGrid(s) + 1
    const contacts = Array.from({ length: span }, () => [])
    const margin = Math.round(.06 * (span - 1))
    let buried = 0, samples = 0, spread = 0
    try {
      renderer.syncTerrain(s, sim)
      for (let step = 0; step <= 195; step++) {
        const live = m.liveSettings(s, sim, detector)
        detector.syncWater(sim, live)
        rig.advance(1 / 30, live, keys)
        const ticks = m.advanceLive(sim, 1 / 30, s, live, detector)
        if (step % 15) continue
        rig.update(16 / 9, live.fov, 0, live, renderer.terrain)
        const { frames, trace } = draw(ctx, live, ticks)
        const water = (await measure(frames[0])).subarray(side * 4 * span ** 2)
        for (let k = 0; k < span; k++) {
          const lane = 4 * k / (span - 1)
          const j = Math.min(3, Math.floor(lane)), start = 24 * (side * 5 + j), u = lane - j
          const lo = (1 - u) * trace[start + 7], hi = u * trace[start + 31]
          if (lo + hi < .5) continue
          const t = (lo * trace[start + 3] + hi * trace[start + 27]) / (lo + hi)
          // Intersect the two rows straddling arrival in the actual mesh.
          let b = 4 * k
          while (b < 4 * span ** 2 && water[b + 3] < t) b += 4 * span
          const a = b - 4 * span
          assert.ok(a >= 0 && b < 4 * span ** 2 && t > .5)
          const f = (t - water[a + 3]) / (water[b + 3] - water[a + 3])
          const point = new Vector3().fromArray(water, a).lerp(new Vector3().fromArray(water, b), f)
          const { x, y, z } = point
          if (m.faceHeight(renderer.terrain.face, x, z - y) > y + .04) buried++
          contacts[k].push(point)
          samples++
          // Measure just inside the two fading edges of the actual sheet.
          // A wide CPU trace alone cannot catch a GPU that falls straight down.
          if (title === 'Black Transit' && (k === margin || k === span - 1 - margin)) {
            while (b < 4 * span ** 2 && water[b + 3] < 1) b += 4 * span
            assert.ok(b < 4 * span ** 2)
            spread += (k === margin ? -1 : 1) * (water[b] - x)
          }
        }
      }
      const active = contacts.filter(c => c.length)
      const drift = key => Math.max(...active.map(c => {
        const values = c.map(p => p[key])
        return Math.max(...values) - Math.min(...values)
      }))
      const name = title + (side ? ' right' : ' left')
      // Check actual stone triangles as well as the collision field.
      // Pulling the ribbon away from the stone also fails this test.
      const exact = ledgeDistances(m, s, contacts)
      assert.equal(exact.uncovered, 0, name)
      assert.equal(exact.buried, 0, name)
      assert.ok(exact.nearestMax < .10, `${name} separated by ${exact.nearestMax} m`)
      assert.equal(samples, span * 14, name)
      if (title === 'Black Transit') assert.ok(spread / contacts[margin].length > .4, `${name} split too little`)
      assert.equal(buried, 0, `${name} buried ${buried} of ${samples} contacts`)
      assert.ok(drift('x') < .04 && drift('y') < .014 && drift('z') < .07, `${name} slips on the rock`)
    } finally {
      detector.disconnect()
      cleanup(ctx)
    }
  }
}

// A separate geometric check on the actual emitted vertices. No production
// readback. The indicated two contacts are on untransformed bank triangles.
if (process.env.CASCADE_DAWN) test('the GPU seats both side jets on stone and releases them into water', async () => {
  const { gpu, globals } = nativeGpu()
  const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode } = globals
  const adapter = await gpu.requestAdapter()
  assert.ok(adapter)
  const device = await adapter.requestDevice()
  // The asynchronous worker and the grid share an adapter in this test.
  // Keep resources alive through the final readback, then close them in
  // dependency order before the Node worker exits.
  // The native binding owns the queue worker through its root GPU. Keep the
  // root and adapter reachable during scene changes and their allocations.
  const roots = [gpu, adapter]
  const resources = []
  const track = resource => {
    resources.push(resource)
    return resource
  }
  const ctx = setup(trickle)
  const { renderer, s, sim } = ctx
  const usage = globalThis.GPUBufferUsage, stages = globalThis.GPUShaderStage
  try {
    const errors = []
    device.addEventListener('uncapturederror', e => errors.push(e.error.message))
    for (let i = 0; i < 4; i++) sim.tick(s)
    const { frames: [frame] } = draw(ctx, s, 4)
    const shader = renderer.p.curtain.vertex.module.code.replace(/@vertex fn fallsVS[^{]+\{/, 'fn flight(id:u32,sourceIndex:u32)->Ribbon{')
    const code = shader + `
      @group(0) @binding(16) var<storage,read_write> vertices:array<vec4f>;
      @compute @workgroup_size(32)
      fn check(@builtin(global_invocation_id) id:vec3u){
        let count=(1u+u32(g.detail.y))*(1u+u32(g.detail.y));
        if(id.x>=2u*count){return;}
        let p=flight(id.x%count,1u+id.x/count);
        vertices[id.x]=vec4f(p.world,p.coords.z);
      }`
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'check' },
    })
    const span = m.sheetGrid(s) + 1
    const size = 2 * span ** 2 * 16
    const uniform = track(device.createBuffer({ size: frame.byteLength, usage: B.UNIFORM | B.COPY_DST }))
    const pts = track(device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC }))
    const readback = track(device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST }))
    const texture = track(device.createTexture({ size: [512, 512], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST }))
    device.queue.writeTexture({ texture }, m.filmGrain(), { bytesPerRow: 512 * 4 }, [512, 512])
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: uniform } },
        { binding: 1, resource: texture.createView() },
        { binding: 2, resource: device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', minFilter: 'linear', magFilter: 'linear' }) },
        { binding: 13, resource: { buffer: track(device.createBuffer({ size: 16, usage: B.STORAGE })) } },
        { binding: 16, resource: { buffer: pts } },
      ],
    })
    async function measure(globals) {
      device.queue.writeBuffer(uniform, 0, globals)
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.dispatchWorkgroups(Math.ceil(2 * span ** 2 / 32))
      pass.end()
      encoder.copyBufferToBuffer(pts, 0, readback, 0, size)
      device.queue.submit([encoder.finish()])
      await readback.mapAsync(GPUMapMode.READ)
      const data = new Float32Array(readback.getMappedRange()).slice()
      readback.unmap()
      assert.deepEqual(errors, [])
      return data
    }
    const withRock = await measure(frame)
    const control = frame.slice()
    globalSpan(control, 'rockLand').fill(0)
    const free = await measure(control)
    const { vertices, solidCount, terrain } = m.landscapes.read(s)
    const pt = new Vector3(), closest = new Vector3()
    for (let side = 0; side < 2; side++) {
      const x = [-3.74, 1.94][side], y = [2.91, 1.4][side]
      const occupied = []
      for (let k = 0; k < solidCount * 8; k += 24) {
        if (vertices[k + 6] !== 0 || Math.abs(vertices[k] - x) > 1.3 ||
            Math.abs(vertices[k + 1] - y) > 1.2 || Math.abs(vertices[k + 2] + 1.4) > 1.3) continue
        occupied.push(new Triangle(...[0, 8, 16].map(d => new Vector3().fromArray(vertices, k + d))))
      }
      let touched = 0, clear = 0, buried = 0
      for (let lane = 0; lane < span; lane++) {
        let seated = false
        for (let row = 0; row < span; row++) {
          const i = (side * span * span + row * span + lane) * 4
          if (withRock[i + 3] < .35) continue
          pt.fromArray(withRock, i)
          if (Math.abs(pt.y - y) < .35 && !seated)
            seated = occupied.some(tri => tri.closestPointToPoint(pt, closest).distanceTo(pt) < .055)
          if (withRock[i + 3] >= 1) {
            if (terrain.at(pt.x, pt.z) <= 0) clear++
            if (terrain.at(free[i], free[i + 2]) > 0) buried++
            break
          }
        }
        if (seated) touched++
      }
      assert.ok(touched >= .95 * span, `side ${side + 1} contacted ${touched}/${span}`)
      assert.ok(clear >= .93 * span && buried >= .93 * span, `side ${side + 1} cleared ${clear} vs ${span-buried}`)
    }
    await checkContactMotion(measure)
    // Read the actual grid under each second plunge. The lower spring
    // also feeds the left pool, so compare against the free-flight grid.
    Object.assign(globalThis, { GPUBufferUsage: B, GPUShaderStage: globals.GPUShaderStage })
    const bed = track(device.createBuffer({ size: terrain.heights.byteLength, usage: B.STORAGE | B.COPY_DST }))
    device.queue.writeBuffer(bed, 0, terrain.heights)
    const grid = track(new m.WaveGrid(device, 256, bed))
    const bytes = 256 * 256 * 16
    const buffer = track(device.createBuffer({ size: bytes, usage: B.MAP_READ | B.COPY_DST }))
    async function waves(landing) {
      const cmd = device.createCommandEncoder()
      grid.clear(cmd)
      grid.advance(cmd, sim, s, 4, landing)
      cmd.copyBufferToBuffer(grid.current, 0, buffer, 0, bytes)
      device.queue.submit([cmd.finish()])
      await buffer.mapAsync(GPUMapMode.READ)
      const data = new Float32Array(buffer.getMappedRange()).slice()
      buffer.unmap()
      return data
    }
    const before = await waves()
    const land = renderer.impact.land
    const after = await waves(land)
    for (const i of [0, 4]) {
      let velocity = 0, foam = 0
      for (let j = 0; j < terrain.heights.length; j++) {
        const x = (j % 256 - 128) * terrain.spacing
        const z = Math.floor(j / 256) * terrain.spacing - 12
        if (terrain.heights[j] > 0 || Math.hypot(x - land[i], z - land[i + 1]) > .35) continue
        velocity += Math.abs(after[j * 4 + 1]) - Math.abs(before[j * 4 + 1])
        foam += after[j * 4 + 2] - before[j * 4 + 2]
      }
      assert.ok(velocity > .01 && foam > .05)
    }
    assert.deepEqual(errors, [])
  } finally {
    Object.assign(globalThis, { GPUBufferUsage: usage, GPUShaderStage: stages })
    cleanup(ctx)
    try {
      await device.queue.onSubmittedWorkDone()
    } finally {
      for (const resource of resources.reverse()) resource.destroy()
      const lost = device.lost
      device.destroy()
      await lost
      roots.length = 0
    }
  }
})

test('pulsing flow changes pressure without crossing rock lanes in Last Light and Wind Through Reeds', () => {
  for (const title of ['Last Light', 'Wind Through Reeds']) {
    const ctx = setup({ ...regressionScene(m, title), quality: 'High' })
    const { s, renderer, sim } = ctx
    try {
      draw(ctx, s)
      const { impact, terrain } = renderer
      impact.update(s, terrain, sim.transit, 5)
      const path = impact.trace.slice()
      const first = impact.land.slice()
      const powers = new Set()
      for (let frame = 0; frame < 720; frame++) {
        impact.update(s, terrain, sim.transit, 5 + frame / 60)
        assert.deepEqual(impact.trace, path)
        for (let offset = 0; offset < first.length; offset += 4) {
          assert.equal(impact.land[offset + 2], first[offset + 2])
        }
        powers.add(impact.land[3])
      }
      assert.ok(first[2] > 0, 'The water must touch the bank')
      assert.ok(powers.size > 1, 'Pressure must follow the live flow')
    } finally {
      cleanup(ctx)
    }
  }
})
