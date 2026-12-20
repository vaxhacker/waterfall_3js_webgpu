import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { m, setup } from './gpu-commands.mjs'

test('spatial display is local to this device, validates old profiles and rounds inside its output cap', () => {
  const saved = m.validateLimits({ ...m.deviceProfiles.Laptop, renderScale: 67, sharpness: 74.6 })
  assert.equal(saved.sharpness, 75)
  assert.deepEqual(m.sceneSize(3840, 2160, saved.renderScale), { width: 2573, height: 1447 })
  assert.equal(m.laptopStart(saved).renderScale, 67)
  for (const renderScale of [undefined, 0, 10, '85', NaN, 200]) {
    assert.equal(m.validateLimits({ ...m.unrestricted, renderScale }).renderScale, 100)
  }
  for (const [n, v] of [
    [undefined, 40],
    [-1, 0],
    [120, 100],
    [Infinity, 40],
    ['75', 40],
  ]) {
    assert.equal(m.validateLimits({ sharpness: n }).sharpness, v)
  }
  for (const renderScale of m.renderScales)
    for (const x of [1, 3, 77, 101, 1920, 16384]) {
      for (const y of [1, 20, 591, 987, 1080, 8192]) {
        const { width, height } = m.sceneSize(x, y, renderScale)
        assert.ok(width >= 1 && width <= x && height >= 1 && height <= y)
        if (x > 1 && y > 1) assert.ok(Math.abs(x * height - y * width) <= (x + y) / 2 + 0.0001)
      }
    }
  assert.ok(!('renderScale' in m.defaults) && !('sharpness' in m.defaults))
})

test('native draws remain unchanged and a mixed stage reconstructs only once after the filter', () => {
  const { s, rig, sim, renderer, device, maps, output } = setup({
    quality: 'High',
    shutter: 0.12,
    filter: 'JPEG',
    filterMix: 0.65,
  })
  const display = new m.SpatialDisplay(device)
  const stage = new m.Stage()
  stage.sim = sim
  stage.camera = rig
  stage.attach(renderer)
  try {
    const mix = new m.Crossfader({ index: 0, settings: s }, 0)
    let previous
    let grid
    for (const [position, scale] of [
      [0, 100],
      [0.1, 67],
      [0.48, 67],
      [0.69, 67],
      [0.95, 50],
      [0.4, 100],
      [0.2, 85],
      [0, 100],
    ]) {
      mix.seek(position)
      const frame = mix.frame()
      stage.scrub(frame)
      const p = display.prepare(output, { renderScale: scale, sharpness: Math.round(100 * position) })
      if (p) {
        assert.equal(p.image.format, output.format)
        if (previous?.width === p.image.width) assert.equal(p.image, previous)
        else assert.ok(!previous || previous.disposed)
        previous = p.image
      } else {
        assert.equal(display.size, undefined)
        assert.ok(!previous || previous.disposed)
        previous = undefined
      }
      device.log.draws.length = 0
      stage.draw(output, frame.settings, 0, 1 / 60, 0, 0.74, p)
      const calls = device.log.draws
      const spatial = calls.filter((c) => c[1] === 'spatialFS')
      assert.equal(spatial.length, Number(scale < 100))
      if (p) assert.deepEqual(calls.at(-1), ['spatialVS', 'spatialFS', 3])
      if (!grid) grid = renderer.grid
      assert.equal(renderer.grid, grid)
    }
    const hdr = device.createTexture({ size: [3840, 2160], format: 'rgba16float' })
    const a = display.prepare(output, { renderScale: 67, sharpness: 0 })
    const b = display.prepare(hdr, { renderScale: 67, sharpness: 100 })
    assert.ok(a.image.disposed)
    assert.equal(b.image.format, hdr.format)
    hdr.destroy()
  } finally {
    display.destroy()
    stage.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

if (process.env.CASCADE_DAWN)
  test('GPU reconstruction preserves constant regions, diagonal edges, gradients and HDR bounds', async () => {
    const { create, globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
    const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode: Mode } = globals
    const saved = { GPUBufferUsage: globalThis.GPUBufferUsage, GPUTextureUsage: globalThis.GPUTextureUsage }
    Object.assign(globalThis, { GPUBufferUsage: B, GPUTextureUsage: T })
    const gpu = create([])
    const device = await (await gpu.requestAdapter()).requestDevice()
    const display = new m.SpatialDisplay(device)
    const errors = []
    device.addEventListener('uncapturederror', (e) => errors.push(e.error.message))
    const out = device.createTexture({
      size: [128, 90],
      format: 'rgba16float',
      usage: T.RENDER_ATTACHMENT | T.COPY_SRC,
    })
    const size = 128 * 90 * 8
    const read = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
    try {
      for (const sharpness of [0, 40, 100]) {
        const pass = display.prepare(out, { renderScale: 50, sharpness })
        const command = device.createCommandEncoder()
        // A small deterministic source with a monotone ramp, sharp impulse,
        // and a diagonal edge. Render it directly.
        const module = device.createShaderModule({
          code: `
       @vertex fn vs(@builtin(vertex_index) id:u32)->@builtin(position) vec4f {
        let p=vec2f(f32((id<<1u)&2u),f32(id&2u));return vec4f(p*2.-1.,0.,1.);
       }
       @fragment fn fs(@builtin(position) p:vec4f)->@location(0) vec4f{
        let ramp=p.x/16.;
        let edge=select(.0,2.,p.x+2.*p.y>68.);
        let impulse=select(0.,3.,i32(p.x)==32);
        return vec4f(ramp,edge,impulse,1.);
       }`,
        })
        const pipeline = device.createRenderPipeline({
          layout: 'auto',
          vertex: { module, entryPoint: 'vs' },
          fragment: { module, entryPoint: 'fs', targets: [{ format: pass.image.format }] },
        })
        const p = command.beginRenderPass({
          colorAttachments: [{ view: pass.image.createView(), loadOp: 'clear', storeOp: 'store' }],
        })
        p.setPipeline(pipeline)
        p.draw(3)
        p.end()
        pass.encode(command)
        command.copyTextureToBuffer({ texture: out }, { buffer: read, bytesPerRow: 1024 }, [128, 90])
        device.queue.submit([command.finish()])
        await read.mapAsync(Mode.READ)
        const { DataUtils } = await import('three')
        const data = Float32Array.from(new Uint16Array(read.getMappedRange()), DataUtils.fromHalfFloat)
        let peak = 0
        for (let y = 0; y < 90; y++)
          for (let x = 0; x < 128; x++) {
            const i = (y * 128 + x) * 4
            const [r, g, b, alpha] = data.subarray(i, i + 4)
            assert.ok(Number.isFinite(r + g + b))
            assert.equal(alpha, 1)
            assert.ok(g >= 0 && g <= 2 && b >= 0 && b <= 3 && r >= 0 && r <= 4)
            if (x > 2 && x < 125 && Math.abs(x + 2 * y - 136) > 6)
              assert.ok(Math.abs(r - (x + 0.5) / 32) < 0.003)
            if (x + 2 * y < 130) assert.equal(g, 0)
            if (x + 2 * y > 142) assert.equal(g, 2)
            if (x < 63 || x > 66) assert.equal(b, 0)
            peak = Math.max(peak, b)
          }
        assert.ok(peak > 2.25, `HDR peak ${peak}`)
        read.unmap()
      }
      assert.deepEqual(errors, [])
    } finally {
      Object.assign(globalThis, saved)
      read.destroy()
      out.destroy()
      display.destroy()
      device.destroy()
    }
  })
