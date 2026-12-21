// CASCADE_DAWN=/path/to/dawn.node node tests/loupe-gpu.mjs
// Use the production loupe shader with a readable stand-in for the swapchain.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/gpu/loupe.ts'], bundle:true, write:false, format:'esm', target:'es2022',
})
const { LoupeMonitor } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)
const { create, globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
Object.assign(globalThis,globals)
const gpu = create(process.platform === 'linux' ? ['backend=vulkan'] : [])
if (!globalThis.navigator) globalThis.navigator = {}
Object.defineProperty(navigator,'gpu',{value:{getPreferredCanvasFormat:()=> 'rgba8unorm'}})
const device = await (await gpu.requestAdapter()).requestDevice()
const errors = []
device.addEventListener('uncapturederror', e => errors.push(e.error.message))
const T = GPUTextureUsage
const draw = {
  canvas: {getContext: name => name === 'webgpu' ? draw : undefined },
  configure({ format, toneMapping }) {
    this.format = format
    this.extended = toneMapping?.mode === 'extended'
  },
  getCurrentTexture() {
    this.paints++
    const {width,height} = this.canvas
    if (this.output?.width !== width) {
      this.output?.destroy()
      this.output = device.createTexture({size:[width,height],format:this.format,usage:T.RENDER_ATTACHMENT|T.COPY_SRC})
    }
    return this.output
  },
  unconfigure() {
    this.output?.destroy()
    this.output = undefined
  },
  paints:0,
}
const source = (blue,width = 9,height = 7) => {
  const texture = device.createTexture({size:[width,height],format:'rgba8unorm',
    usage:T.COPY_SRC|T.COPY_DST|T.TEXTURE_BINDING})
  const data = new Uint8Array(width*height*4)
  for(let y = 0; y < height; y++) for(let x = 0; x < width; x++)
    data.set([x*24,y*32,blue,255],(y*width+x)*4)
  device.queue.writeTexture({texture},data,{bytesPerRow:width*4},[width,height])
  return texture
}
async function pixel(x = 2,y = 2) {
  const cmd = device.createCommandEncoder()
  const buffer = device.createBuffer({size:8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  cmd.copyTextureToBuffer({texture:draw.output,origin:[x,y]},{buffer},[1,1])
  device.queue.submit([cmd.finish()])
  await buffer.mapAsync(GPUMapMode.READ)
  const Type = draw.extended ? Uint16Array : Uint8Array
  const value = Array.from(new Type(buffer.getMappedRange(),0,4))
  buffer.unmap()
  buffer.destroy()
  return value
}
const view = {x:.5,y:.5,width:5/9,height:5/7,resolution:5,pixels:true,mode:'Live'}
let dimensions
const feed = {
  view:()=>view,frame:(w,h)=>{ dimensions = [w,h] },failed:()=>assert.fail('GPU draw failed'),
}
const monitor = new LoupeMonitor(draw.canvas,feed)
const a = source(80), b = source(136), small = source(36,5,5)
const hdr = device.createTexture({size:[1,1],format:'rgba16float',usage:T.COPY_SRC|T.COPY_DST|T.TEXTURE_BINDING})
try {
  assert.equal(draw.paints,0)
  monitor.paint(device,a,false,false)
  assert.deepEqual(dimensions,[9,7])
  assert.deepEqual(await pixel(),[96,96,80,255])
  assert.deepEqual(await pixel(0,0),[48,32,80,255])
  assert.deepEqual(await pixel(4,4),[144,160,80,255])
  assert.equal(monitor.reference,undefined)
  assert.equal(monitor.paused,undefined)
  // The sky on the first row of the presentation is reachable, without depth.
  const home = { ...view }
  for (const [x,want] of [[0,0],[.5,96],[1,192]]) {
    view.x = x
    view.y = 0
    monitor.paint(device,a,false,false)
    assert.deepEqual(await pixel(),[want,0,80,255])
  }
  Object.assign(view, home)
  view.width *= .5
  view.height *= .5
  view.pixels = false
  monitor.paint(device,a,false,false)
  assert.deepEqual(await pixel(3,3),[108,112,80,255])
  view.mode = 'Freeze'
  monitor.paint(device,a,false,false)
  const count = draw.paints
  a.destroy()
  monitor.paint(device,b,false,false)
  assert.equal(draw.paints,count)
  view.x = .72
  feed.refresh()
  assert.deepEqual(await pixel(),[144,96,80,255])
  view.mode = 'Split'
  monitor.paint(device,b,false,false)
  assert.deepEqual(await pixel(1),[132,96,80,255])
  assert.deepEqual(await pixel(3),[156,96,136,255])
  monitor.suspend()
  assert.equal(feed.refresh,undefined)
  assert.equal(draw.output,undefined)
  monitor.paint(device,b,true,true)
  assert.deepEqual(await pixel(1),[132,96,80,255])
  b.destroy()
  view.mode = 'Live'
  view.x = 1
  view.pixels = true
  feed.refresh()
  assert.equal(monitor.reference,undefined)
  assert.deepEqual(await pixel(),[192,96,136,255])
  assert.ok((await pixel(4))[2] < 40,'out-of-frame samples must not extend the last pixel')
  monitor.paint(device,small,true,true)
  assert.deepEqual(dimensions,[5,5])
  assert.deepEqual(await pixel(),[96,64,36,255])
  const extended = [0x4000,0x3800,0x4400,0x3c00] // 2.0, 0.5, 4.0, 1.0
  device.queue.writeTexture({texture:hdr},new Uint16Array(extended),{},[1,1])
  view.mode = 'Freeze'
  monitor.paint(device,hdr,false,false)
  assert.equal(draw.extended,true)
  assert.equal(monitor.paused,undefined)
  assert.deepEqual(await pixel(),extended)
  monitor.close()
  assert.equal(draw.output,undefined)
  assert.equal(monitor.reference,undefined)
  assert.equal(feed.refresh,undefined)
  await device.queue.onSubmittedWorkDone()
  assert.deepEqual(errors,[])
  console.log('Loupe pixels, interpolation, pause, reference retention, split, resize, HDR and cleanup passed.')
} finally {
  monitor.close()
  a.destroy()
  b.destroy()
  small.destroy()
  hdr.destroy()
  device.destroy()
}
