import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/sim/film-palette.ts'],
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
})
const { filmPatches, printSample } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

export function verifyRolls(stocks) {
  const rolls = new Set()
  for (const stock of stocks) {
    const proof = filmPatches.map((p) => printSample(stock, p))
    rolls.add(JSON.stringify(proof))
    if (/^ilford/i.test(stock)) {
      for (const [r, g, b] of proof) assert.ok(r === g && g === b, stock)
    }
    let previous = -Infinity
    for (let j = 0; j <= 256; j++) {
      const x = j / 256
      const result = printSample(stock, [x, x, x])
      assert.ok(result.every(Number.isFinite))
      const y = result.reduce((sum, c) => sum + c, 0)
      assert.ok(y >= previous, stock)
      previous = y
    }
  }
  assert.equal(rolls.size, stocks.length)
  const ortho = 'ILFORD ORTHO PLUS'
  assert.ok(printSample(ortho, [1, 0, 0])[0] < printSample(ortho, [0, 0, 1])[0])
  const filter = 'ILFORD SFX 200'
  assert.ok(printSample(filter, [0.28, 0.6, 0.1])[0] > 0.8)
  assert.ok(printSample(filter, [0.12, 0.25, 0.82])[0] < 0.1)
}

export async function compareRolls(stocks, binding) {
  const { create, globals } = createRequire(import.meta.url)(resolve(binding))
  const { GPUBufferUsage: B, GPUMapMode: M } = globals
  const gpu = create([])
  const adapter = await gpu.requestAdapter()
  const device = await adapter.requestDevice()
  try {
    const source = await readFile('src/gpu/post.wgsl', 'utf8')
    const samples = [...filmPatches]
    for (const r of [0, 0.18, 0.5, 1])
      for (const g of [0, 0.18, 0.5, 1]) for (const b of [0, 0.18, 0.5, 1]) samples.push([r, g, b])
    const inputs = samples.map((p) => 'vec3f(' + p.map((x) => x.toFixed(6)).join(',') + ')').join(',\n')
    const count = samples.length
    const code =
      source.slice(source.indexOf('fn luma('), source.indexOf('}', source.indexOf('fn luma(')) + 1) +
      source.slice(source.indexOf('fn dyePrint('), source.indexOf('fn printFilm(')) +
      `
        const inputSamples=array<vec3f,${count}>(${inputs});
        @group(0) @binding(0) var<storage,read_write> out:array<vec4f>;
        @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) id:vec3u){
          if (id.x < ${count}u) {
            out[id.y*${count}u+id.x]=vec4f(stockColor(inputSamples[id.x], f32(id.y)),1.);
          }
        }`
    const module = device.createShaderModule({ code })
    assert.deepEqual(
      (await module.getCompilationInfo()).messages.filter((x) => x.type === 'error').map((x) => x.message),
      [],
    )
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module, entryPoint: 'proof' },
    })
    const size = count * stocks.length * 16
    const buffer = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer } }],
    })
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.dispatchWorkgroups(Math.ceil(count / 32), stocks.length)
    pass.end()
    encoder.copyBufferToBuffer(buffer, 0, read, 0, size)
    device.queue.submit([encoder.finish()])
    await read.mapAsync(M.READ)
    const values = new Float32Array(read.getMappedRange())
    let maximum = 0
    for (const [i, stock] of stocks.entries())
      for (const [j, v] of samples.entries()) {
        const expected = printSample(stock, v)
        for (const [k, c] of expected.entries()) {
          const measured = values[(i * count + j) * 4 + k]
          const error = Math.abs(c - measured)
          maximum = Math.max(maximum, error)
          assert.ok(error < 0.00001, `${stock} ${v} channel ${k}: ${measured} vs ${c}`)
        }
      }
    read.unmap()
    buffer.destroy()
    read.destroy()
    console.log('Darkroom · GPU stock swatches', count * stocks.length, 'max absolute difference', maximum)
  } finally {
    device.destroy()
  }
}
