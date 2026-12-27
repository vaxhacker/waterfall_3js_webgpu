import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalSpan, globalsLength, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const quiet = { bloom: 0, halation: 0, shafts: 0, moonShafts: 0, lampMist: 0, filmBypass: false }
const glow = ['highlightsFS', 'horizontalGlowFS', 'bloomFS']

test('only bloom and halation need highlight filtering, shafts use the shared depth pass', () => {
  const { renderer, device, maps, output, rig, sim, s } = setup(quiet)
  const draw = patch => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return device.log.draws.map(([, shader]) => shader).filter(shader => glow.includes(shader))
  }
  try {
    assert.deepEqual(draw({}), [])
    assert.deepEqual(draw({ sunColumns: 135, sunlight: 0 }), [])
    assert.deepEqual(draw({ sunColumns: 135, sunlight: 1 }), ['bloomFS'])
    assert.deepEqual(draw({ shafts: 40 }), ['bloomFS'])
    assert.equal(renderer.images.horizontalGlow, undefined)
    assert.deepEqual(draw({ bloom: 33 }), glow)
    const scratch = renderer.images.horizontalGlow
    assert.equal(scratch.width, Math.ceil(output.width / 4))
    assert.equal(scratch.height, Math.ceil(output.height / 4))
    assert.deepEqual(draw({ halation: .6 }), glow)
    assert.deepEqual(draw({ bloom: 33, halation: .6, shafts: 40 }), glow)
    assert.deepEqual(draw({ shafts: 40 }), ['bloomFS'])
    assert.deepEqual(draw({ halation: .6, filmBypass: true }), [])
    assert.equal(renderer.images.horizontalGlow, scratch)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('sunlit air enters the full mirror before pool shading and stays out of compact reflections', () => {
  const { renderer, device, maps, output, rig, sim, s } = setup({ ...quiet, model: 'Physical', quality: 'High' })
  const draw = (patch = {}, target = output) => {
    device.log.draws.length = 0
    renderer.render(target, rig, sim, { ...s, sunlight: 1, sunColumns: 145, reflection: 100, ...patch }, 0)
    return device.log.draws.map(([, shader]) => shader)
      .filter(shader => ['reflectedColumnsFS', 'addColumnsFS', 'poolFS', 'bloomFS'].includes(shader))
  }
  const small = device.createTexture({ size: [640, 360], format: output.format })
  try {
    assert.deepEqual(draw(), ['reflectedColumnsFS', 'addColumnsFS', 'poolFS', 'bloomFS'])
    const frames = device.log.uniforms.filter(data => data.length === globalsLength)
    const mirror = frames.find(data => globalSpan(data, 'detail')[2] === 1)
    assert.ok(mirror, 'the full mirror has a separate camera')
    const parameters = globalSpan(mirror, 'cinemaSurface')
    assert.ok(parameters[1] > 0)
    assert.equal(parameters[2], renderer.images.mirror.height)
    assert.deepEqual(draw({ reflection: 0 }), ['poolFS', 'bloomFS'])
    assert.deepEqual(draw({ sunColumns: 0 }), ['poolFS'])
    assert.deepEqual(draw({ quality: 'Low', trace: false }, small), ['poolFS', 'bloomFS'])
  } finally {
    renderer.destroy()
    small.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
})

// Place a single HDR glint at each of the 16 possible offsets in a 4 × 4 tile.
// The gold satellites used to leave detached copies when they crossed the sky.
test('the glow pass spreads tiny highlights evenly and clips sun columns to visible, sunlit air',
  { skip: !process.env.CASCADE_DAWN }, async () => {
    const { gpu, globals } = nativeGpu()
    const { GPUTextureUsage: T, GPUBufferUsage: B, GPUMapMode } = globals
    const device = await (await gpu.requestAdapter()).requestDevice()
    const { renderer, maps, output } = setup(quiet)
    const n = 128, size = [n, n]
    const texture = (side, format = 'rgba16float') => device.createTexture({
      size: [side, side], format, usage: T.TEXTURE_BINDING | T.COPY_DST | T.RENDER_ATTACHMENT | T.COPY_SRC,
    })
    try {
      const image = texture(n * 4), a = texture(n), b = texture(n)
      const blank = texture(1, 'rgba8unorm').createView()
      const depth = texture(1, 'depth32float').createView()
      const sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
      const uniforms = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
      const read = device.createBuffer({ size: n * n * 8, usage: B.MAP_READ | B.COPY_DST })
      const values = new Float32Array(globalsLength)
      globalSpan(values, 'screen').set([n * 4, n * 4])
      globalSpan(values, 'photoUV').set([1, 1])
      globalSpan(values, 'whitewater')[3] = 1
      globalSpan(values, 'optics')[1] = 1
      const pixels = new Uint16Array(n * n * 64)
      const centres = [16, 48, 80, 112]
      for (const [j, y] of centres.entries()) for (const [i, x] of centres.entries()) {
        pixels[4 * ((4 * y + j) * 4 * n + 4 * x + i)] = 0x5000 // 32 in binary16
      }
      device.queue.writeTexture({ texture: image }, pixels, { bytesPerRow: 32 * n }, [4 * n, 4 * n])
      const passes = await Promise.all(glow.map(async (entryPoint, index) => {
        const { code } = [renderer.p.highlights, renderer.p.horizontalGlow, renderer.p.bloom][index].fragment.module
        const module = device.createShaderModule({ code })
        const pipeline = await device.createRenderPipelineAsync({
          layout: 'auto', vertex: { module, entryPoint: 'quad' },
          fragment: { module, entryPoint, targets: [{ format: a.format }] },
        })
        const group = (slot, resources) => device.createBindGroup({
          layout: pipeline.getBindGroupLayout(slot),
          entries: Object.entries(resources).map(([binding, resource]) => ({ binding: Number(binding), resource })),
        })
        const frame = group(0, { 0: { buffer: uniforms }, 2: sampler, ...(index === 2 && {
          1: blank, 3: depth, 4: device.createSampler({ compare: 'less-equal' }),
        }) })
        const inputs = group(1, { 0: [image, a, b][index].createView(),
          ...(index === 0 && { 5: blank, 6: blank, 7: blank }), ...(index === 2 && { 1: depth }) })
        const view = [a, b, a][index].createView()
        return cmd => {
          const pass = cmd.beginRenderPass({ colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store' }] })
          pass.setPipeline(pipeline)
          pass.setBindGroup(0, frame)
          pass.setBindGroup(1, inputs)
          pass.draw(3)
          pass.end()
        }
      }))
      const measure = async (draws = passes) => {
        device.queue.writeBuffer(uniforms, 0, values)
        const cmd = device.createCommandEncoder()
        for (const draw of draws) draw(cmd)
        cmd.copyTextureToBuffer({ texture: a }, { buffer: read, bytesPerRow: n * 8 }, size)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(GPUMapMode.READ)
        const result = new Uint16Array(read.getMappedRange()).slice()
        read.unmap()
        return result
      }
      // Positive finite half floats sort in the same order as their bit patterns.
      const halo = await measure(), red = (x, y) => halo[4 * (y * n + x)]
      const peak = red(16, 16)
      assert.ok(peak > 0 && peak < 0x7c00)
      for (const y of centres) for (const x of centres) {
        assert.ok(Math.abs(red(x, y) - peak) <= 2)
        for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          let last = peak
          for (let k = 1; k <= 12; k++) {
            const next = red(x + dx * k, y + dy * k)
            assert.ok(next <= last)
            if (k < 4) assert.ok(next > 0)
            last = next
          }
          assert.equal(last, 0)
        }
      }
      globalSpan(values, 'coverage')[0] = 1 // No material sends bloom.
      assert.ok((await measure()).every(value => value === 0))

      // Aim horizontally through the openings with the sun directly overhead.
      // The blank depth texture returns zero. Translate the corresponding
      // plane from behind the pillars to just in front of the eye.
      globalSpan(values, 'optics')[1] = 0
      globalSpan(values, 'cinemaSurface')[1] = 1
      globalSpan(values, 'eye').set([0, 2.4, 10])
      globalSpan(values, 'sun')[1] = 1
      const inv = globalSpan(values, 'inv')
      inv.set([8, 0, 0, 0, 0, 4, 0, 0, 0, 0, 1, 0, 0, 2.4, -4, 1])
      const beams = await measure()
      assert.ok(beams.every(v => v < 0x7c00), 'finite sunlight')
      const row = Array.from({ length: n }, (_, x) => beams[4 * (n * (n / 2) + x)])
      assert.ok(row.some(v => v > 0x3000) && row.includes(0), 'bright shafts separated by shade')
      inv[14] = 9.5
      assert.ok((await measure()).every(v => v === 0), 'near surface cuts off the shafts')
      inv[14] = -4
      globalSpan(values, 'detail')[3] = 1
      globalSpan(values, 'light')[14] = .5
      assert.ok((await measure()).every(v => v === 0), 'no sunlight behind an opaque caster')

      // Keep real scene depth and mirror depth separate in the renderer.
      // Here both test passes read a blank z=0 plane and inv moves it.
      const mirror = await Promise.all([renderer.p.reflectedColumns, renderer.p.addColumns].map(async (pass, i) => {
        const module = device.createShaderModule({ code: pass.fragment.module.code })
        const pipeline = await device.createRenderPipelineAsync({
          layout: 'auto', vertex: { module, entryPoint: 'quad' },
          fragment: { module, entryPoint: pass.fragment.entryPoint, targets: [{ format: a.format }] },
        })
        const group = (slot, entries) => device.createBindGroup({ layout: pipeline.getBindGroupLayout(slot), entries })
        const frame = group(0, [
          { binding: 0, resource: { buffer: uniforms } },
          ...i ? [] : [
            { binding: 1, resource: blank }, { binding: 2, resource: sampler },
            { binding: 3, resource: depth }, { binding: 4, resource: device.createSampler({ compare: 'less-equal' }) },
          ],
        ])
        const inputs = group(1, [{ binding: 1, resource: depth }, ...i ? [{ binding: 0, resource: b.createView() }] : []])
        return cmd => {
          const layer = cmd.beginRenderPass({ colorAttachments: [{ view: (i ? a : b).createView(), loadOp: 'clear', storeOp: 'store' }] })
          layer.setPipeline(pipeline)
          layer.setBindGroup(0, frame)
          layer.setBindGroup(1, inputs)
          layer.draw(3)
          layer.end()
        }
      }))
      globalSpan(values, 'detail')[2] = 1
      inv[13] = -8
      assert.ok((await measure(mirror)).every(v => v === 0), 'a caster shadows the reflected leg')
      globalSpan(values, 'detail')[3] = 0
      const reflected = await measure(mirror)
      assert.ok(reflected.every(v => v < 0x7c00) && reflected.some(v => v > 0x3000), 'sunlit air beyond the water')
      globalSpan(values, 'flood')[0] = 3
      assert.ok((await measure(mirror)).every(v => v === 0), 'submerged camera')
      globalSpan(values, 'flood')[0] = 0
      inv[13] = 5
      inv[5] = 0
      assert.ok((await measure(mirror)).every(v => v === 0), 'the ray never enters the air')
    } finally {
      renderer.destroy()
      maps.destroy()
      output.destroy()
      device.destroy()
    }
  })
