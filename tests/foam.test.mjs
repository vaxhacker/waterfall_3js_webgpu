import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceForAudit, globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

test('surface pressure, gravity, inertia and drag use SI units and a single radius', () => {
  const s = { ...m.defaults, tension: 72, density: 1000, gravity: 10, viscosity: 1, fluidity: 1 }
  const { cohesion, diffusivity } = m.filmCoefficients(s)
  close(cohesion, 0.000072, 1e-12)
  close(diffusivity, 1e-6, 1e-12)
  const small = m.bubbleNumbers(s, 0.001, 0.4)
  const large = m.bubbleNumbers(s, 0.002, 0.4)
  close(small.pressure, 144)
  close(large.pressure, small.pressure / 2)
  close(large.bond, small.bond * 4)
  close(large.weber, small.weber * 2)
  close(large.ohnesorge, small.ohnesorge / Math.SQRT2)
  for (const liquid of Object.values(m.liquids)) {
    const point = m.bubbleNumbers({ ...s, ...liquid }, 0, 12)
    assert.ok(Object.values(point).every(Number.isFinite))
  }
})

const inputs = [
  'bubbleFeed',
  'bubbleCell',
  'bubbleRaft',
  'bubbleLight',
  'bubbleBody',
  'bubbleSkin',
  'bubbleDetail',
]
const close = (x, y, t = 1e-5) => assert.ok(Math.abs(x - y) <= t, `${x} should equal ${y} ± ${t}`)

test('all foam controls map independently to the primary and mirror shaders', () => {
  const settings = { ...m.defaults }
  const start = m.sheetUniforms(settings)
  const keys = Object.keys(m.whitewater.controls).filter(
    (k) => k.startsWith('foam') && !['foamVeins', 'foamDrift', 'foamRaft', 'foamCurl'].includes(k),
  )
  const seen = new Set()
  for (const k of keys) {
    assert.ok(m.assignable(k), k)
    const [, low, high] = m.controls[k]
    const value = settings[k] === high ? low : high
    const end = m.sheetUniforms({ ...m.defaults, [k]: value })
    const index = start.findIndex((v, i) => v !== end[i])
    assert.ok(index >= 20 && !seen.has(index), k)
    seen.add(index)
    assert.deepEqual(start.with(index, end[index]), end, k)
    settings[k] = value
  }
  assert.equal(seen.size, 28)
  const { device, sim, rig, output, renderer, maps, s } = setup({
    ...settings,
    quality: 'High',
    reflection: 100,
  })
  try {
    renderer.render(output, rig, sim, s, 1)
    const frames = device.log.uniforms.filter((u) => u.length === globalsLength)
    assert.equal(frames.length, 2)
    for (const frame of frames) {
      const values = inputs.flatMap((name) => readGlobal(frame, name))
      const material = m.filmCoefficients(s)
      assert.deepEqual(readGlobal(frame, 'thermal').slice(-2), [material.cohesion, material.diffusivity].map(Math.fround))
      assert.deepEqual(values, m.sheetUniforms(s).slice(-28).map(Math.fround))
    }
    const step = device.log.uniforms[0]
    close(step[36], s.foamFeed)
    close(step[37], Math.exp(-step[1] / s.foamDrain))
    close(step[38], s.foamBreak * (1 - s.freeze / 100) * s.foamFilm)
    close(step[39], s.foamRenew)
    close(step[40], s.foamBurst)
    close(step[41], m.waveSpeed(s))
    assert.deepEqual(m.validateSettings({ ...settings }), settings)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

// The optional native run executes the production compute shader on a
// small pool. The CPU only injects an impulse and measures the result.
if (process.env.CASCADE_DAWN)
  test('GPU carries wet foam across a stopped inlet, decays with two clocks and respects rock cells', async () => {
    const { gpu, globals } = nativeGpu()
    const device = await (await gpu.requestAdapter()).requestDevice()
    const previous = { GPUBufferUsage: globalThis.GPUBufferUsage, GPUShaderStage: globalThis.GPUShaderStage }
    Object.assign(globalThis, {
      GPUBufferUsage: globals.GPUBufferUsage,
      GPUShaderStage: globals.GPUShaderStage,
    })
    const B = globals.GPUBufferUsage
    const n = 48
    const count = n * n
    const bed = device.createBuffer({ size: 256 * 256 * 4, usage: B.STORAGE | B.COPY_DST })
    const read = device.createBuffer({ size: count * 16, usage: B.MAP_READ | B.COPY_DST })
    device.pushErrorScope('validation')
    const grid = new m.WaveGrid(device, n, bed)
    const s = {
      ...m.defaults,
      liquid: 'Water',
      liquidMix: 0,
      flow: 0,
      fallDelay: 0,
      freeze: 0,
      current: 2,
      foamLife: 3,
      foamDrain: 0.62,
      basin: 24,
      riverEnabled: false,
      foamDrift: 1,
      whirlSpeed: 0,
      foamBreak: 0,
      sideJets: 0,
      outfallCount: 0,
      foamBurst: 1,
    }
    const sim = new m.Simulation()
    const offset = (n * n) / 2 + n / 2
    const sample = (v, i) => ({
      wet: (v[i * 4 + 3] & 65535) / 65535,
      liquid: Math.max(0, (v[i * 4 + 3] >>> 16) - 8192) / 16383,
    })
    const inject = () => {
      sim.impacts.push({ x: 0, z: 0, radius: 0.21, strength: 1.25 })
    }
    async function run(steps, patch = {}, clear = false) {
      const cmd = device.createCommandEncoder()
      if (clear) grid.clear(cmd)
      sim.time += steps * m.STEP
      grid.advance(cmd, sim, { ...s, ...patch }, steps)
      cmd.copyBufferToBuffer(grid.current, 0, read, 0, count * 16)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(globals.GPUMapMode.READ)
      const data = read.getMappedRange().slice(0)
      read.unmap()
      const f = new Float32Array(data)
      const u = new Uint32Array(data)
      assert.ok(f.every(Number.isFinite))
      let weight = 0,
        z = 0,
        water = 0
      for (let i = 0; i < count; i++) {
        const amount = f[4 * i + 2]
        if (amount <= 0) continue
        weight += amount
        z += (amount * (Math.floor(i / n) - n * 0.5) * s.basin) / n
        water += amount * sample(u, i).liquid
      }
      const at = (i) => ({ ...sample(u, i), mass: f[i * 4 + 2] })
      return { weight, z: z / weight, fresh: water / weight, at }
    }
    try {
      inject()
      const start = await run(1)
      close(start.at(offset).mass, 0.53 * 1.25)
      close(start.fresh, 1)
      close(start.at(offset).wet, 1)
      const drift = await run(60)
      close(drift.z, 1, 0.002)
      close(drift.weight / start.weight, Math.exp(-0.5 / s.foamLife), 0.0002)
      close(drift.fresh, Math.exp(-0.5 / s.foamDrain), 0.002)
      const retained = await run(60, { foamDrift: 0 })
      close(retained.z, drift.z, 0.001)
      assert.ok(retained.fresh < drift.fresh)
      inject()
      const next = await run(1, { foamDrift: 0 })
      assert.ok(next.at(offset).liquid > 0.89)
      inject()
      const off = await run(1, { foamFeed: 0 }, true)
      close(off.weight, 0)
      const terrain = new Float32Array(256 * 256).fill(-1)
      terrain.fill(1, 132 * 256, 140 * 256)
      device.queue.writeBuffer(bed, 0, terrain)
      inject()
      const wall = await run(10, {}, true)
      assert.equal(wall.at(offset + n).mass, -1)
      assert.equal(wall.at(offset + n).liquid, 0)
      assert.ok(wall.at(offset + 2 * n).mass < 0.0001)
      const err = await device.popErrorScope()
      assert.equal(err, null, err?.message)
    } finally {
      grid.destroy()
      bed.destroy()
      read.destroy()
      device.destroy()
      Object.assign(globalThis, previous)
    }
  })

// Read the production shader on both sides of a moving phase reset.
// The signal is measured before grading, display conversion or denoising.
if (process.env.CASCADE_DAWN)
  test('GPU foam resolves two cell scales, fades at distance and preserves the submerged light path', async () => {
    const { gpu, globals } = nativeGpu()
    const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode: mode } = globals
    const device = await (await gpu.requestAdapter()).requestDevice()
    const { renderer, output, rig, device: audit, maps, s, sim } = setup({ foliage: false })
    try {
      const resolution = 128
      const bytes = resolution ** 2 * 48
      const code = `${renderer.p.pool.vertex.module.code}
        @group(0) @binding(10) var<storage,read_write> result:array<vec4f>;
        @compute @workgroup_size(8,8) fn checkFilms(@builtin(global_invocation_id) id:vec3u){
          let i=3u*(id.x+${resolution}u*id.y);
          let p=vec3f(.00078*f32(id.x),0.,.00078*f32(id.y));
          let eye=normalize(vec3f(.46,.89,-.27));
          let size=select(.00081,.087,id.y>=64u);
          let wet=foamDetail(p,eye,vec3f(0.,1.,0.),vec2f(.081,-.032),vec2f(.04,-.01),size,
                             vec4f(0.),vec4f(0.),g.crt.y,1.,.84,0.,0.);
          result[i]=vec4f(wet.cover,wet.scattering,wet.rim,wet.gleam);
          let down=vec3f(0.,-1.,0.);
          let f=.001+.997*f32(id.x)/127.;
          result[i+1u]=vec4f(
            liquidPath(p,p+.6*down,down,1.,f),
            liquidPath(p,p+.05*down,down,1.,f),
            liquidPath(p,p+.6*down,down,1.,50.),
            liquidPath(p,p+.6*down,down,0.,f));
          let at=vec2f(id.xy)/32.-vec2f(2.,1.);
          let q=landing(at,g.jetFlight.x,1.,0.,g.impactSpan,g.impactAxis);
          let width=landingRadius(1.,0.,g.impactSpan);
          let v=foamCurrent(at,q,g.eye.w,1.,g.impactAxis.xy,vec2f(width,g.impactAxis.z),
                            g.raft.y,0.,vec4f(0.),0.,1.,g.labEddies[0],g.labWake);
          result[i+2u]=vec4f(v,currentLace(at,v,vec2f(0.),q,width,1.));
          if(id.y==127u){
            let dx=vec4f(1.,0.,0.,0.);
            let dy=vec4f(0.,1.,0.,2.);
            result[i+2u]=vec4f(foamOffset(dx,vec4f(dy.xy,0.,0.),-.25,1.).y,
              foamOffset(dx,dy,-.25,1.).y,foamOffset(dx,dy,.25,1.).y,foamOffset(dx,dy,-1.,1.).y);
          }
        }
      `
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module: device.createShaderModule({ code }), entryPoint: 'checkFilms' },
      })
      const uniform = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
      const result = device.createBuffer({ size: bytes, usage: B.STORAGE | B.COPY_SRC })
      const read = device.createBuffer({ size: bytes, usage: B.MAP_READ | B.COPY_DST })
      const grain = device.createTexture({
        size: [512, 512],
        format: 'rgba8unorm',
        usage: T.TEXTURE_BINDING | T.COPY_DST,
      })
      let seed = 5
      const noise = Uint8Array.from(
        { length: 512 * 512 * 4 },
        () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          return seed >>> 24
        },
      )
      device.queue.writeTexture({ texture: grain }, noise, { bytesPerRow: 512 * 4 }, [512, 512])
      const group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniform } },
          { binding: 1, resource: grain.createView() },
          {
            binding: 2,
            resource: device.createSampler({
              minFilter: 'linear',
              magFilter: 'linear',
              addressModeU: 'repeat',
              addressModeV: 'repeat',
            }),
          },
          { binding: 10, resource: { buffer: result } },
        ],
      })
      const run = async (patch = {}, seconds = 0.31) => {
        sim.time = seconds
        audit.log.uniforms.length = 0
        renderer.render(
          output,
          rig,
          sim,
          { ...s, crtWidth: 0.58, foamCell: 19, foamFilm: 1, depth: 3, ...patch },
          0,
        )
        device.queue.writeBuffer(
          uniform,
          0,
          audit.log.uniforms.find((u) => u.length === globalsLength),
        )
        const cmd = device.createCommandEncoder()
        const pass = cmd.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(resolution / 8, resolution / 8)
        pass.end()
        cmd.copyBufferToBuffer(result, 0, read, 0, bytes)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(mode.READ)
        const all = new Float32Array(read.getMappedRange().slice(0))
        read.unmap()
        assert.ok(all.every(Number.isFinite))
        return all
      }
      const clear = await run({ foamPores: 0 })
      const slack = await run({ tension: 6 })
      const taut = await run({ tension: 350 })
      const thickLiquid = await run({ viscosity: 14000 })
      const weightless = await run({ gravity: 0.1 })
      const response = (a, b) => a.reduce((d, v, i) => (i % 12 < 4 ? d + Math.abs(v - b[i]) : d), 0)
      assert.ok(response(slack, taut) > 10, 'tension must affect the rendered rims')
      assert.ok(response(slack, thickLiquid) > 10, 'viscous resistance must change the films')
      assert.ok(response(clear, weightless) > 10, 'gravity must change the films')
      const fine = await run({ foamPores: 2 })
      const thick = await run({ foamPores: 0, foamThickness: 2.5 })
      const even = await run({ foamPores: 0, foamSort: 0 })
      let beads = 0,
        walls = 0,
        groups = 0
      for (let i = 0; i < clear.length; i += 12) {
        assert.ok(clear[i] >= 0 && clear[i] <= 1)
        if (i < clear.length / 2) {
          beads += clear[i] - fine[i]
          walls += thick[i] - clear[i]
          groups += Math.abs(clear[i] - even[i])
        } else {
          assert.equal(clear[i], fine[i])
          assert.equal(fine[i + 2], 0)
          assert.equal(fine[i + 3], 0)
        }
        close(clear[i + 4], 3)
        if (i % (resolution * 12)) assert.ok(clear[i + 5] <= clear[i + 5 - 12])
        close(clear[i + 6], 0.6)
        close(clear[i + 7], 0.6)
      }
      assert.ok(beads > 1 && walls > 1 && groups > 1, JSON.stringify({ beads, walls, groups }))
      // The final row probes uniform drift, opposite phases and the cap.
      const last = clear.length - 4
      assert.deepEqual([...clear.slice(last)], [0, .375, 0, .5])
      // The CPU moves landed pigment and the GPU carries bubbles over
      // the same curved footprint, in world metres on both sides.
      const patch = {
        flow: 10.5, fallDelay: 0, pulse: 0, fallDirection: 1, freeze: 0, riverEnabled: false,
        current: 0, whirlSpeed: 0, foamCurl: 1.6, foamDrift: 1, waterfallShape: 'Horseshoe',
      }
      let original
      for (const labEddy of [0, 1, 2, 0]) {
        const state = { ...patch, labEddy }
        const current = m.dyeCurrent({ ...s, ...state }, sim.transit, .31)
        const field = await run(state)
        let deviation = 0
        for (let y = 0; y < resolution - 1; y += 7) for (let x = 0; x < resolution; x += 5) {
          const i = 12 * (y * resolution + x)
          const { vx, vz } = current.velocity(x / 32 - 2, y / 32 - 1)
          close(field[i + 8], vx, .0001)
          close(field[i + 9], vz, .0001)
          if (original) deviation += Math.abs(field[i + 8] - original[i + 8]) + Math.abs(field[i + 9] - original[i + 9])
        }
        if (!original) original = field
        else if (labEddy) assert.ok(deviation > 1, 'moving eddies change the sampled current')
        else assert.equal(deviation, 0, 'disabling motion restores the original velocities')
      }
      for (const boundary of [0.5 / 1.1, 1 / 1.1]) {
        const before = await run({}, boundary - 1e-6)
        const after = await run({}, boundary + 1e-6)
        const difference = before.reduce((a, v, i) => a + Math.abs(v - after[i]), 0) / before.length
        assert.ok(difference < 0.0001, `phase jump of ${difference}`)
      }
    } finally {
      renderer.destroy()
      maps.destroy()
      output.destroy()
      device.destroy()
    }
  })

test('rock films dry faster in sun or wind and take up rain until a stable wet fraction', () => {
  const calm = { ...m.defaults, wind: 0, sunlight: 0, weather: 'Clear', freeze: 0 }
  const [shade, clear] = m.rockFilmRates(calm)
  const [sun] = m.rockFilmRates({ ...calm, sunlight: 1, elevation: 65 })
  const [wind] = m.rockFilmRates({ ...calm, wind: -2 })
  const [cold] = m.rockFilmRates({ ...calm, freeze: 100 })
  const [loss, gain] = m.rockFilmRates({ ...calm, weather: 'Rain', rain: 100 })
  assert.equal(clear, 0)
  assert.ok(sun > wind && wind > shade && shade > cold && cold > 0)
  assert.ok(gain / (gain + loss) > .9)
})

test('waves upload film rates separately from the steps and reuse them until the weather changes', () => {
  const device = deviceForAudit()
  const bed = device.createBuffer({ size: 256 * 256 * 4 })
  const grid = new m.WaveGrid(device, 128, bed)
  const sim = new m.Simulation()
  const s = { ...m.defaults, liquid: 'Water', liquidMix: 0, weather: 'Rain', rain: 75 }
  try {
    for (const [rain, changed] of [[75, true], [75, false], [0, true], [0, false]]) {
      s.rain = rain
      sim.tick(s)
      device.log.uniforms.length = 0
      grid.advance(device.createCommandEncoder(), sim, s, 1)
      const [steps, world] = device.log.uniforms
      assert.equal(steps.length, 64 * m.solverSteps(s, 128))
      assert.equal(device.log.uniforms.length, changed ? 2 : 1)
      if (changed) {
        assert.equal(world.length, 36)
        assert.deepEqual([...world.slice(2, 4)], m.rockFilmRates(s))
      }
    }
  } finally {
    grid.destroy()
    bed.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('eddy uniforms use substep time and keep the sheet dividers when switching drivers', () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({ liquid: 'Water', liquidMix: 0 })
  try {
    const cuts = Float32Array.from([.57, 140 / 360, .72, .51])
    const states = new Map()
    for (const labEddy of [0, 1, 2, 0]) {
      const state = { ...s, labEddy, fallIrregularity: 57, fallNotch: 140, fallFray: 72, fallTrickle: 51 }
      sim.time = 2.5
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, state, 3)
      const frames = device.log.uniforms
      const steps = frames.find(u => u.length >= 3 * 64 && u.length % 64 === 0 && u[4] > 2.47 && u[4] <= 2.5)
      assert.ok(steps)
      const current = readGlobal(frames.find(u => u.length === globalsLength), 'labEddies')
      const last = steps.slice(-16, -12)
      if (labEddy) {
        const extra = frames.find(u => u.length === 12 && u[0] === labEddy)
        assert.deepEqual(extra.slice(4, 8), cuts)
        assert.deepEqual([...last], current.slice(0, 4))
        assert.notDeepEqual(steps.slice(48, 52), last)
        assert.notDeepEqual(states.get(1), last)
        states.set(labEddy, last)
      } else {
        assert.deepEqual(last, cuts)
        assert.ok(current.every(v => v === 0))
      }
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})
