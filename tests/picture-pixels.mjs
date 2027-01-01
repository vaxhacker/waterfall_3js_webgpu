import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { shaderText } from '../build/shader-text.mjs'
import { nativeGpu } from './native-gpu.mjs'

/** A dark plate and three solid colors make it possible to check the actual
 * frames at the taps, independently of the rest of the landscape. */
export async function checkPicturePixels() {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export * from './packages/waterfall-core/src/gpu/video-bus'
      export * from './packages/waterfall-core/src/gpu/picture-passes'
      export * from './packages/waterfall-core/src/gpu/light-writer'
      export * from './packages/waterfall-core/src/sim/picture-devices'
    ` },
    bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', plugins: [shaderText],
  })
  const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
  const { gpu, globals } = nativeGpu()
  const adapter = await gpu.requestAdapter()
  if (process.env.PICTURE_CPU_ONLY) assert.match(adapter.info.description + adapter.info.device, /swiftshader|llvmpipe|lavapipe/i)
  const device = await adapter.requestDevice()
  device.pushErrorScope('validation')
  const { GPUTextureUsage: T, GPUBufferUsage: B, GPUMapMode: M } = globals
  const saved = { GPUTextureUsage: globalThis.GPUTextureUsage, GPUBufferUsage: globalThis.GPUBufferUsage }
  Object.assign(globalThis, { GPUTextureUsage: T, GPUBufferUsage: B })
  const writer = new m.LightWriter(device)
  const effects = new m.PicturePasses(device)
  const bus = new m.VideoBus(device)
  const surface = format => device.createTexture({
    size: [64,32], format, usage: T.RENDER_ATTACHMENT | T.TEXTURE_BINDING | T.COPY_SRC | T.COPY_DST,
  })
  const src = surface('rgba16float'), aux = surface('rgba16float'), z = surface('depth32float')
  const bytes = 64 * 32 * 8
  const buf = device.createBuffer({ size: bytes, usage: B.COPY_DST | B.MAP_READ })
  const read = async (cmd, image) => {
    cmd.copyTextureToBuffer({ texture: image }, { buffer: buf, bytesPerRow: 512 }, [64,32])
    device.queue.submit([cmd.finish()])
    await buf.mapAsync(M.READ)
    const pixels = new Uint16Array(buf.getMappedRange()).slice()
    buf.unmap()
    return pixels
  }
  const clear = (cmd, color, depth) => cmd.beginRenderPass({
    colorAttachments: [{ view: src.createView(), loadOp:'clear', clearValue: [...color,1], storeOp:'store' }],
    depthStencilAttachment: { view: z.createView(), depthLoadOp:'clear', depthClearValue:depth, depthStoreOp:'store' },
  }).end()
  const s = {
    ...Object.assign({},...m.pictureGroups.map(g => g.defaults)), audioTempo:120,
    dubMix:100, dubFeedback:0, dubA:0, dubB:0, dubC:0, dubRed:500, dubGreen:250,
  }
  try {
    for (const [i, color] of [[1,0,0],[0,1,0],[0,0,1]].entries()) {
      const cmd = device.createCommandEncoder()
      clear(cmd,color,1)
      s.routerSource = 2-i
      if (s.routerSource) {
        effects.pickup(cmd,src,s.routerSource===2)
        // Cueing blue between pickup and record must not erase red or green.
        clear(cmd,[0,0,1],1)
        effects.pickup(cmd,src,false,'preview')
        clear(cmd,color,1)
      }
      effects.echo(cmd,src,aux,s,i/4)
      const pixels = await read(cmd,aux)
      if (i===2) {
        assert.ok(pixels[0] > 0x3a00 && pixels[0] < 0x3c00, 'red from reference print')
        assert.deepEqual([...pixels.slice(1,4)],[0x3c00,0x3c00,0x3c00],'previous green and live blue')
      }
    }
    const mat = { elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1] }
    const vp = { elements:[.2,0,0,0,0,.32,0,0,0,0,.1,0,0,-.95,.1,1] }
    const rig = { vp, camera:{ matrixWorld:mat, position:{ toArray:()=>[0,4,10] } } }
    for (const mode of ['ribbon','jet']) for (const depth of [0,1]) {
      const cmd = device.createCommandEncoder()
      clear(cmd,[0,0,0],depth)
      writer.draw(cmd,src,z,rig,{ ...s, penLight:mode==='ribbon'?3:0, penWidth:.22, emitCount:mode==='jet'?80:0, emitSize:.23 },.8)
      const pixels = await read(cmd,src)
      assert.equal(pixels.some((v,i)=>i%4!==3 && v>0), !!depth, mode+' respects depth')
    }
    const cmd = device.createCommandEncoder()
    clear(cmd,[0,0,0],1)
    writer.draw(cmd,src,z,rig,{ ...s, penLight:3, penWidth:.3 },.2)
    effects.blur(cmd,src,aux,{ ...s, lensDrag:12, lensMotion:1 },.2)
    const blurred = await read(cmd,src)
    assert.ok(blurred.some((v,i)=>i%4!==3 && v>0))
    // Program and preview are red and green, the independent recorder is
    // blue. Check the actual half-float pixels, including a return to FX.
    const route = {program:1,preview:2,record:3,tape:4,fx:5,mix:.25}
    bus.prepare(route,64,32,1,true,true,true,true)
    const frame = device.createCommandEncoder()
    for (const [n, value] of [[1,0,0],[0,1,0],[0,0,1]].entries()) {
      clear(frame,value,1)
      bus.tap(frame,n+1,src)
    }
    frame.copyTextureToTexture({texture:src},{texture:bus.filtered},[64,32])
    assert.equal(bus.effectInput,bus.filtered)
    frame.copyTextureToTexture({texture:src},{texture:bus.effectTarget},[64,32])
    bus.finish(frame,aux,true)
    assert.deepEqual([...(await read(frame,aux)).slice(0,4)],[0x3a00,0x3400,0,0x3c00])
    const pixel = async texture => [...(await read(device.createCommandEncoder(),texture)).slice(0,3)]
    assert.deepEqual(await pixel(bus.preview),[0,0x3c00,0])
    assert.deepEqual(await pixel(bus.recorder),[0,0,0x3c00])
    // Cueing a different plate at rest must not change Program or Rec.
    // Keep the same signal time so this cannot advance the FX return.
    for (const [program, preview, expected] of [
      [1, 2, [0x3c00,0,0]], [1, 3, [0x3c00,0,0]], [3, 1, [0,0,0x3c00]],
    ]) {
      bus.prepare({ ...route, program, preview, mix: 0 },64,32,1,true,true,true,true)
      const cut = device.createCommandEncoder()
      bus.finish(cut,aux,true)
      assert.deepEqual([...(await read(cut,aux)).slice(0,3)],expected)
      assert.deepEqual(await pixel(bus.recorder),[0,0,0x3c00])
    }
    bus.prepare(route,64,32,2,true,true,true,true)
    assert.notEqual(bus.effectInput,bus.effectTarget)
    assert.deepEqual(await pixel(bus.effectInput),[0,0,0x3c00])
    const paused = device.createCommandEncoder()
    clear(paused,[1,0,0],1)
    paused.copyTextureToTexture({texture:src},{texture:bus.effectTarget},[64,32])
    bus.finish(paused,aux,true)
    device.queue.submit([paused.finish()])
    bus.prepare(route,64,32,2,true,true,true,true)
    const again = device.createCommandEncoder()
    clear(again,[0,1,0],1)
    again.copyTextureToTexture({texture:src},{texture:bus.effectTarget},[64,32])
    bus.finish(again,aux,true)
    device.queue.submit([again.finish()])
    assert.deepEqual(await pixel(bus.effectInput),[0x3c00,0,0], 'a repaint cannot advance the feedback memory')
    bus.prepare(route,64,32,0,true,true,true,true)
    assert.equal(bus.effectInput,bus.filtered,'rewind clears the return')
    const issue = await device.popErrorScope()
    assert.equal(issue?.message,undefined)
  } finally {
    bus.destroy()
    effects.destroy()
    writer.destroy()
    src.destroy()
    aux.destroy()
    z.destroy()
    buf.destroy()
    device.destroy()
    Object.assign(globalThis,saved)
  }
}
