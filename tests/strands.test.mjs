import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'
import { withParts } from './wgsl-parts.mjs'

const label = 'Depth behind the falls'
const traced = { quality: 'High', trace: true, look: 'Photorealistic', crestRefract: 1, crestClarity: 1, freeze: 0 }

/** Draw once and return the depth copies of the frame with everything bound to the falls. */
function frame({ renderer, output, rig, sim, device }, s) {
  const copies = [], encode = device.createCommandEncoder
  device.createCommandEncoder = () => {
    const cmd = encode()
    cmd.copyTextureToTexture = (from, to, size) => {
      if (to.texture.label !== label) return
      from.texture.use()
      to.texture.use()
      assert.ok(from.texture.usage & GPUTextureUsage.COPY_SRC)
      assert.ok(to.texture.usage & GPUTextureUsage.COPY_DST)
      assert.equal(from.texture.format, to.texture.format)
      assert.deepEqual([to.texture.width, to.texture.height], size)
      assert.deepEqual([from.texture.width, from.texture.height], size)
      copies.push(to.texture)
    }
    return cmd
  }
  device.log.uniforms.length = 0
  renderer.render(output, rig, sim, s, 0)
  device.createCommandEncoder = encode
  return { copies, globals: device.log.uniforms.find((u) => u.length === globalsLength) }
}

test('Falls that refract the scene keep one picture of the depth behind them, others keep none', () => {
  const ctx = setup(traced), { s, renderer, maps, output, device } = ctx
  assert.ok(m.traceCurtain(s))
  try {
    const [first] = frame(ctx, s).copies
    assert.ok(first)
    assert.deepEqual(frame(ctx, s).copies, [first], 'one copy a frame, into the same texture')
    assert.deepEqual(frame(ctx, { ...s, trace: false }).copies, [])
    assert.ok(!first.disposed)
    // Other quality means other targets, and nothing of the old ones may stay.
    assert.deepEqual(frame(ctx, { ...s, quality: 'Low' }).copies, [])
    assert.ok(first.disposed)
    const [second] = frame(ctx, s).copies
    assert.ok(second && second !== first && !second.disposed)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('The columns under the lip of a falls with a bridge stand behind its water', () => {
  // A saved scene can still stand where Multnomah Falls stood before it got a land of its own.
  const earlier = { region: 'Cedar ravine', waterfallShape: 'Multnomah', basin: 30, rockHeight: 1.14, rockWidth: 0.9, rockTilt: 0.1, strata: 1.5, opening: 1.55, lip: 0.43 }
  for (const [name, patch] of [['Multnomah Falls', earlier], ['The Drowned Moor', {}]]) {
    const { vertices, solidCount } = m.landscapes.read({ ...m.preset(m.presets.findIndex((p) => p.name === name)), ...patch })
    let lip = -9, cliff = -9
    for (let i = 0; i < solidCount * 8; i += 8) {
      const away = Math.abs(vertices[i] + .72), y = vertices[i + 1], z = vertices[i + 2]
      // Between the shelf and the loose rocks of the bank on top.
      if (y < 3.5 || y > 5.5 || z > -1.5) continue
      if (away < .75) lip = Math.max(lip, z)
      else if (away > 1.2 && away < 2.6) cliff = Math.max(cliff, z)
    }
    assert.ok(lip < -3.05, `${name}: the lip reaches ${lip}`)
    assert.ok(cliff > -2.7, `${name}: the cliff beside it keeps its relief, ${cliff}`)
  }
})

if (process.env.CASCADE_DAWN)
  test('A skin fades where a stone hides the sheet behind it, and nowhere else', async () => {
    const ctx = setup(traced), { globals: shot } = frame(ctx, ctx.s)
    const vp = readGlobal(shot, 'vp'), eye = readGlobal(shot, 'eye')
    ctx.renderer.destroy()
    ctx.maps.destroy()
    ctx.output.destroy()
    const { gpu, globals } = nativeGpu()
    const { GPUBufferUsage: B, GPUMapMode: M, GPUTextureUsage: T } = globals
    const device = await (await gpu.requestAdapter()).requestDevice()
    const clip = (p) => [0, 1, 2, 3].map((r) => vp[r] * p[0] + vp[4 + r] * p[1] + vp[8 + r] * p[2] + vp[12 + r])
    const falls = await readFile('src/gpu/falls.wgsl', 'utf8')
    assert.match(falls, /if\(!feeder&&r\.layer>\.5\)\{body\.alpha\*=skinLeft\(r,faceNormal\);\}/)
    const module = device.createShaderModule({ code: await withParts(`
      struct Globals{vp:mat4x4f,eye:vec4f}
      struct Ribbon{pos:vec4f,world:vec3f,layer:f32}
      struct Skin{pos:vec4f,world:vec4f}
      @group(0) @binding(0) var<uniform> g:Globals;
      @group(0) @binding(1) var<storage,read_write> result:array<f32>;
      @group(0) @binding(2) var<uniform> skin:Skin;
      @group(1) @binding(2) var solidDepth:texture_depth_2d;
      @compute @workgroup_size(1) fn main(){
        result[0]=skinLeft(Ribbon(skin.pos,skin.world.xyz,skin.world.w),vec3f(0.,0.,3.));
      }`, 'falls') })
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'main' } })
    const upload = (data) => {
      const buffer = device.createBuffer({ size: data.byteLength, usage: B.UNIFORM | B.COPY_DST })
      device.queue.writeBuffer(buffer, 0, data)
      return buffer
    }
    const camera = upload(new Float32Array([...vp.slice(0, 16), ...eye.slice(0, 3), 0]))
    const out = device.createBuffer({ size: 4, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size: 4, usage: B.COPY_DST | B.MAP_READ })
    /** The share left of a skin at p with stone `behind` metres further along the ray. */
    async function left(p, layer, behind, side = 4) {
      const way = p.map((v, i) => v - eye[i]), far = Math.hypot(...way)
      const stone = clip(p.map((v, i) => v + way[i] / far * behind)), here = clip(p)
      const texture = device.createTexture({ size: [side, side], format: 'depth32float', usage: T.RENDER_ATTACHMENT | T.TEXTURE_BINDING })
      const skin = upload(new Float32Array([0, 0, here[2] / here[3], 1 / here[3], ...p, layer]))
      const cmd = device.createCommandEncoder()
      cmd.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: texture.createView(),
        depthClearValue: stone[2] / stone[3], depthLoadOp: 'clear', depthStoreOp: 'store' } }).end()
      const pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries:
        [camera, out, skin].map((buffer, binding) => ({ binding, resource: { buffer } })) }))
      pass.setBindGroup(1, device.createBindGroup({ layout: pipeline.getBindGroupLayout(1),
        entries: [{ binding: 2, resource: texture.createView() }] }))
      pass.dispatchWorkgroups(1)
      pass.end()
      cmd.copyBufferToBuffer(out, 0, read, 0, 4)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(M.READ)
      const [value] = new Float32Array(read.getMappedRange().slice(0))
      read.unmap()
      texture.destroy()
      skin.destroy()
      return value
    }
    try {
      for (const p of [[-.7, 1, -2.4], [2.5, 4.5, -2.8], [-3, .3, -2]]) for (const layer of [1, 2]) {
        const way = p.map((v, i) => v - eye[i])
        // The sheet hangs .17 m behind the first skin, longer along a slanted ray.
        const sheet = .17 * layer * Math.hypot(...way) / Math.abs(way[2])
        const at = `${p} layer ${layer}`
        assert.equal(await left(p, layer, .2 * sheet), 0, at)
        const half = await left(p, layer, .6 * sheet)
        assert.ok(half > .4 && half < .6, `${at}: ${half}`)
        // Rock right behind the sheet, or far behind it, takes nothing.
        for (const k of [1, 1.5, 12]) assert.equal(await left(p, layer, k * sheet), 1, `${at} ${k}`)
        // One texel stands for no picture of the depth.
        assert.equal(await left(p, layer, .2 * sheet, 1), 1, at)
      }
    } finally {
      for (const buffer of [camera, out, read]) buffer.destroy()
      device.destroy()
    }
  })
