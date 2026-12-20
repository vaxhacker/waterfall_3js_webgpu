// Run from the project root with CASCADE_DAWN=.cache/dawn.node node "<this file>"
// Use the same production WaveGrid and impulse as tests/foam.test.mjs.
// The strike belongs to tick four in every grouping. Earlier builds only
// record an unstamped impact list, consumed on the first dispatch of a draw.
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const { m } = await import(pathToFileURL(resolve('tests/gpu-commands.mjs')).href)
const { create, globals } = createRequire(import.meta.url)(
  resolve(process.env.CASCADE_DAWN ?? '.cache/dawn.node'),
)
const gpu = create([])
const adapter = await gpu.requestAdapter()
const device = await adapter.requestDevice()
console.log([adapter.info?.vendor, adapter.info?.architecture, adapter.info?.description])
Object.assign(globalThis, { GPUBufferUsage: globals.GPUBufferUsage, GPUShaderStage: globals.GPUShaderStage })
const n = 48,
  B = globals.GPUBufferUsage
const bed = device.createBuffer({ size: 256 * 256 * 4, usage: B.STORAGE | B.COPY_DST })
const read = device.createBuffer({ size: n * n * 16, usage: B.MAP_READ | B.COPY_DST })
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
try {
  for (const batches of [[1, 1, 1, 1], [2, 2], [4]]) {
    const sim = new m.Simulation()
    const grid = new m.WaveGrid(device, n, bed)
    try {
      for (const [j, k] of batches.entries()) {
        sim.time += k * m.STEP
        // An unstamped manual hit belongs to the current tick in ImpactSchedule.
        if (j === batches.length - 1) sim.impacts.push({ x: 0, z: 0, radius: 0.21, strength: 1.25 })
        const cmd = device.createCommandEncoder()
        grid.advance(cmd, sim, s, k)
        if (j === batches.length - 1) cmd.copyBufferToBuffer(grid.current, 0, read, 0, n * n * 16)
        device.queue.submit([cmd.finish()])
      }
      await read.mapAsync(globals.GPUMapMode.READ)
      const f = new Float32Array(read.getMappedRange().slice(0))
      read.unmap()
      let z = 0,
        w = 0
      for (let i = 0; i < n * n; i++) {
        const c = Math.max(f[i * 4 + 2], 0)
        z += c * (Math.floor(i / n) - n / 2) * (s.basin / n)
        w += c
      }
      console.log({ batches, centerHeight: f[4 * ((n * n) / 2 + n / 2)], z: z / w, w })
    } finally {
      grid.destroy()
    }
  }
} finally {
  bed.destroy()
  read.destroy()
  device.destroy()
}
