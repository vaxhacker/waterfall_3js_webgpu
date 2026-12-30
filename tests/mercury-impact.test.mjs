import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceForAudit, m } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const silver = {
  ...m.preset(m.presets.findIndex(({ name }) => name === 'Mirror Test')),
  basin: 24,
  liquidMix: 0,
  flow: 8,
  pulse: 0,
  gravity: 9.81,
  current: 0,
  wind: 0,
  freeze: 0,
  riverEnabled: false,
  sideJets: 0,
  impactSurge: 0,
  fallSmoothing: 0,
  foamFeed: 0.2,
  foamBreak: 0,
  metalWake: 1,
  metalWobble: 0,
  metalSpread: 1,
  metalCords: 4,
}
const plain = { ...silver, liquid: 'Water' }
const mix = { ...plain, liquidB: 'Liquid metal', liquidMix: 25, mixBias: 0 }

test('Soft Landing keeps separate metal collars even at the low end of a pulse', () => {
  const s = m.preset(m.presets.findIndex(({ name }) => name === 'Soft Landing'))
  const [half] = m.landingShape(s)
  const speed = Math.sqrt(m.riverFlow(s) * (1 - s.pulse / 100) / 10.5)
  const pitch = 2 * half * (.13 + .87 * speed) / s.metalCords
  // silverFoot fades out unresolved collars between 5.2 and 2.35 grid cells.
  assert.ok(pitch * 128 / s.basin > 2.35, 'Low shows separate contacts')
  assert.ok(pitch * 256 / s.basin >= 5.2, 'High resolves the full collar')
  assert.ok(s.metalRise > 0 && s.metalWake > 0 && s.plunge > 0 && s.ripple > 0)
})

test('Soft Landing reflects its surroundings and keeps one grade on the strands, spray and pool', () => {
  const s = m.preset(m.presets.findIndex(({ name }) => name === 'Soft Landing'))
  assert.ok(s.sheetLocal > 0 && s.metalMouth > 0)
  for (const key of ['Shift', 'Saturation', 'Brightness']) {
    assert.equal(s['zoneSheet' + key], s['zonePool' + key])
    assert.equal(s['zoneSpray' + key], s['zonePool' + key])
  }
})

function tick(grid, cmd, settings) {
  const sim = new m.Simulation()
  sim.tick(settings)
  grid.clear(cmd)
  grid.advance(cmd, sim, settings, 1)
}

test('metal pressure follows both liquid slots and clears once on returning to a water scene', () => {
  assert.equal(silver.liquid, 'Liquid metal')
  const device = deviceForAudit()
  const bed = device.createBuffer({ size: 256 * 256 * 4 })
  const grid = new m.WaveGrid(device, 128, bed)
  const upload = (s) => {
    device.log.uniforms.length = 0
    tick(grid, device.createCommandEncoder(), s)
    return device.log.uniforms.find((u) => u.length === 12)
  }
  assert.equal(upload(plain), undefined)
  const packed = upload(silver)
  assert.equal(packed[0], 4)
  assert.equal(packed[3], 1)
  assert.equal(packed[4], 1)
  assert.equal(packed[5], 1)
  assert.ok(packed[7] > 0)
  const reverse = upload({ ...mix, fallDirection: -1, metalCords: 7, metalWake: 1.5 })
  assert.equal(reverse[0], 7)
  assert.equal(reverse[4], 0.25)
  assert.equal(reverse[5], 1.5)
  assert.ok(reverse[7] < 0)
  assert.equal(upload(plain)[4], 0)
  assert.equal(upload(plain), undefined)
  grid.destroy()
  bed.destroy()
  assert.equal(device.log.live, 0)
})

test('metal contact readings follow the same gravity, spread and surface tension as the pool', () => {
  const optics = (s, label) => m.equations(s, 1).Optics.find((row) => row.label === label)?.value
  const spacing = 'Metal wake spacing'
  const speed = 'Metal wave speed'
  assert.equal(optics(plain, spacing), undefined)
  for (const metalSpread of [0.5, 1, 1.75]) {
    const s = { ...mix, metalSpread }
    const k = 24 / Math.sqrt(metalSpread)
    assert.ok(Math.abs(optics(s, spacing) - (200 * Math.PI) / k) < 1e-8)
    assert.ok(optics(s, speed) > optics({ ...s, gravity: 1.62 }, speed))
    assert.ok(optics(s, speed) > optics({ ...s, tension: 0 }, speed))
  }
})

if (process.env.CASCADE_DAWN)
  test('GPU metal wakes split at the selected cords, respect freezing and leave plain water unchanged', async (t) => {
    const { gpu, globals } = nativeGpu()
    const device = await (await gpu.requestAdapter()).requestDevice()
    const saved = { GPUBufferUsage: globalThis.GPUBufferUsage, GPUShaderStage: globalThis.GPUShaderStage }
    const B = globals.GPUBufferUsage
    const n = 384
    const bytes = n * n * 16
    try {
      Object.assign(globalThis, { GPUBufferUsage: B, GPUShaderStage: globals.GPUShaderStage })
      device.pushErrorScope('validation')
      const bed = device.createBuffer({ size: 256 * 256 * 4, usage: B.STORAGE | B.COPY_DST })
      const read = device.createBuffer({ size: bytes, usage: B.MAP_READ | B.COPY_DST })
      const grid = new m.WaveGrid(device, n, bed)
      // The first-step foam tracer records the pressure envelope before the
      // signed, oscillating velocity carrier. Sampling peaks in abs(v) alone
      // counts both halves of each ripple. Read both fields from the GPU.
      async function profile(settings, trace = false) {
        const cmd = device.createCommandEncoder()
        tick(grid, cmd, settings)
        cmd.copyBufferToBuffer(grid.current, 0, read, 0, bytes)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(globals.GPUMapMode.READ)
        const cells = new Float32Array(read.getMappedRange())
        assert.ok(cells.every(Number.isFinite))
        const line = new Float32Array(n)
        for (let i = 0; i < n * n; i++) {
          const sample = trace ? cells[4 * i + 2] : Math.abs(cells[4 * i + 1])
          line[i % n] = Math.max(line[i % n], sample)
        }
        read.unmap()
        return line
      }
      const peaks = (line) => {
        const threshold = Math.max(...line) * 0.21
        return line.filter((v, i) => v > threshold && v >= line[i - 1] && v > line[i + 1]).length
      }
      const clean = await profile(plain)
      assert.ok(Math.max(...clean) > 0)
      for (const metalCords of [2, 3, 4, 5]) {
        const line = await profile({ ...silver, metalCords }, true)
        const v = Math.max(...(await profile({ ...silver, metalCords })))
        assert.ok(v > 0)
        t.diagnostic(`${metalCords} outlets, ${peaks(line)} peaks, maximum ${v.toFixed(5)} m/s`)
        assert.equal(peaks(line), metalCords)
      }
      for (const patch of [{ freeze: 100 }, { flow: 0 }, { metalWake: 0 }, { fallDirection: 0 }])
        assert.equal(Math.max(...(await profile({ ...silver, ...patch }))), 0, JSON.stringify(patch))
      assert.deepEqual(await profile({ ...plain, metalWake: 0 }), clean)
      // A trace of a side stream must not switch off all the metal outlets.
      const blend = { ...mix, liquidMix: 90 }
      const jets = await profile({ ...blend, sideJets: 0.5 })
      const center = (p) => p.slice(n / 2 - 20, n / 2 + 8)
      assert.deepEqual(center(jets), center(await profile(blend)))
      assert.notDeepEqual(center(jets), center(clean))
      grid.destroy()
      read.destroy()
      bed.destroy()
      assert.equal(await device.popErrorScope(), null)
    } finally {
      Object.assign(globalThis, saved)
      device.destroy()
    }
  })
