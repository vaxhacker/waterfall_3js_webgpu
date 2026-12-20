import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { globalsLength, m, setup, readGlobal } from './gpu-commands.mjs'

const close = (actual, wanted, epsilon = 0.00003) =>
  assert.ok(Math.abs(actual - wanted) < epsilon, `${actual} vs ${wanted}`)
const recipes = [m.printDials.defaults, ...m.printLooks.map((l) => l.patch)]
const extremes = [1, 2].map((i) =>
  Object.fromEntries(m.printKeys.map((k) => [k, m.printDials.controls[k][i]])),
)
const shapes = [...recipes, ...extremes]
const energy = (ev) => 0.18 * 2 ** ev

test('Neutral wedges remain monotone and finite from absolute black to the half float ceiling', () => {
  for (const s of shapes) {
    close(m.exposedLight(s, 0), s.toneFloor / 100)
    close(m.exposedLight(s, 0.18), s.toneGrey / 100)
    const d = 0.000001,
      slope = s.toneSlope / 100
    for (const side of [-d, d]) close((m.exposedLight(s, energy(side)) - s.toneGrey / 100) / side, slope)
    let previous = 0
    for (let ev = -24; ev <= 20; ev += 1 / 64) {
      const value = m.grayResponse(s, ev)
      assert.ok(Number.isFinite(value) && value <= 1 && value >= previous - 1e-12)
      previous = value
    }
    close(m.highlightChroma(s, s.toneWhite), 1)
    close(m.highlightChroma(s, s.toneWhite + 2), 2 ** (-0.04 * s.toneBleach))
    for (const [key, ev] of Object.entries(m.curveAnchors)) {
      const light = m.exposedLight(s, energy(ev))
      close(m.fitBend(s, key, light), s[key])
      const [, min, max] = m.printDials.controls[key]
      close(m.fitBend(s, key, -1), key === 'toneToe' ? max : min)
      close(m.fitBend(s, key, 2), key === 'toneToe' ? min : max)
    }
  }
})

test('Five editable print curves have public controls and can be reset without moving tints', () => {
  assert.equal(m.printLooks.length, 5)
  for (const patch of recipes) {
    const scene = m.validateSettings({ ...m.preset(0), ...patch })
    for (const key of m.printKeys) {
      assert.ok(m.isGradeKey(key))
      assert.ok(m.isPrintKey(key))
      assert.deepEqual(m.controls[key], m.printDials.controls[key])
      close(scene[key], patch[key])
    }
    close(m.effectiveCurve({ ...scene, gradeMix: 20 }), 0.2 * patch.toneMix)
    close(m.effectiveCurve({ ...scene, gradeBypass: true }), 0)
  }
})
test('The post curve follows Color mix and bypass without new draws or targets', () => {
  const { renderer, rig, sim, s, device, output, maps } = setup({ shadows: false, reflection: 0 })
  const { log } = device
  function draw(t) {
    log.uniforms.length = log.draws.length = 0
    renderer.render(output, rig, sim, t, 0)
    const frame = log.uniforms.find((u) => u.length === globalsLength)
    const values = [...readGlobal(frame, 'printCurve'), ...readGlobal(frame, 'printColor')]
    const expected = m.printUniforms(t, t.gradeBypass ? 0 : t.gradeMix / 100)
    for (const [i, value] of expected.entries()) close(values[i], value)
    return [log.live, log.draws.length]
  }
  try {
    draw(s)
    const baseline = draw(s)
    for (const p of recipes) {
      assert.deepEqual(draw({ ...s, ...p, gradeMix: 37 }), baseline)
      assert.deepEqual(draw({ ...s, ...p, gradeBypass: true }), baseline)
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(log.live, 0)
})

if (process.env.CASCADE_DAWN)
  test('The actual WGSL print agrees with the graph on neutral and saturated light, including HDR shoulder', async () => {
    const { create, globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
    const { GPUBufferUsage: B, GPUMapMode: M } = globals
    const gpu = create([])
    const adapter = await gpu.requestAdapter()
    const device = await adapter.requestDevice()
    try {
      const wgsl = await readFile('src/gpu/post.wgsl', 'utf8')
      const count = 128
      const snips = shapes
        .map((s, i) => {
          const v = m.printUniforms(s)
          const arg = (k) =>
            'vec4f(' +
            v
              .slice(k, k + 4)
              .map((x) => x.toFixed(8))
              .join(',') +
            ')'
          return `case ${i}u:{shape=${arg(0)};dye=${arg(4)};}`
        })
        .join('\n')
      const shader =
        wgsl.slice(wgsl.indexOf('fn outputSRGB('), wgsl.indexOf('// Register the plates')) +
        `
   @group(0) @binding(0) var<storage,read_write> samples:array<vec4f>;
   @compute @workgroup_size(64)
   fn ramp(@builtin(global_invocation_id) id:vec3u) {
     var shape:vec4f;
     var dye:vec4f;
     switch id.y{${snips}default:{return;}}
     let ev=f32(id.x)*.1875-10.;
     let energy=select(.18*exp2(ev),0.,id.x==0u);
     let peak=max(0.,energy-.012*(1.-shape.x));
     let sdr=developPrint(vec3f(peak),1.,shape,dye);
     let hdr=developPrint(vec3f(peak)*vec3f(1.,.35,.02),4.,shape,dye);
     samples[id.y*${count}u+id.x]=vec4f(sdr.base.r+abs(sdr.specular.r),hdr.base.y,hdr.base.z,hdr.base.r+hdr.specular.r);
   }`
      const module = device.createShaderModule({ code: shader })
      assert.deepEqual(
        (await module.getCompilationInfo()).messages.filter((m) => m.type === 'error'),
        [],
      )
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module, entryPoint: 'ramp' },
      })
      const size = count * shapes.length * 16
      const out = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
      const read = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
      const group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: out } }],
      })
      const encoder = device.createCommandEncoder()
      const compute = encoder.beginComputePass()
      compute.setPipeline(pipeline)
      compute.setBindGroup(0, group)
      compute.dispatchWorkgroups(count / 64, shapes.length)
      compute.end()
      encoder.copyBufferToBuffer(out, 0, read, 0, size)
      device.queue.submit([encoder.finish()])
      await read.mapAsync(M.READ)
      const result = new Float32Array(read.getMappedRange())
      const srgb = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)
      for (const [i, s] of shapes.entries()) {
        for (let j = 0; j < count; j++) {
          const point = (i * count + j) * 4
          const ev = j * 0.1875 - 10
          const mix = s.toneMix / 100
          const c = Math.max(0, (j ? energy(ev) : 0) - 0.012 * (1 - mix))
          const neutral = m.printValue(s, c)
          close(result[point], srgb(neutral))
          const floor = s.toneFloor / 100
          const chroma = c ? m.highlightChroma(s, Math.log2(c / 0.18)) : 1
          for (const [k, f] of [0.35, 0.02].entries()) {
            const base = m.printValue(m.printDials.defaults, c * f)
            const color = floor + (1 + (f - 1) * chroma) * (m.exposedLight(s, c) - floor)
            close(result[point + 1 + k], srgb(base * (1 - mix) + color * mix))
          }
          const offset = Math.max(0, c - 1) ** 2
          close(result[point + 3], srgb(neutral + (3 * offset) / (offset + 24)))
        }
      }
      read.unmap()
      read.destroy()
      out.destroy()
    } finally {
      device.destroy()
    }
  })
