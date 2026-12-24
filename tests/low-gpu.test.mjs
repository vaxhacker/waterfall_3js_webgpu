import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { m, setup } from './gpu-commands.mjs'

function release({ renderer, maps, output, device }) {
  renderer.destroy()
  maps.destroy()
  output.destroy()
  assert.equal(device.log.live, 0)
}

test('the light map follows a moving robot arm and rests with it', () => {
  const state = setup({ ...m.preset(m.sceneIndex('Salvage Weather')), quality: 'Low', shadows: true, foliage: false, skiff: 0 })
  const { renderer, s, rig, sim, device, output } = state
  const draw = (settings) => {
    device.log.draws.length = 0
    sim.time += 1 / 4
    renderer.render(output, rig, sim, { ...s, ...settings }, 0)
    return device.log.draws.some(([vs]) => vs === 'shadowVS')
  }
  try {
    assert.ok(s.machineRobot && s.machineCycle)
    draw({})
    for (let i = 0; i < 3; i++) assert.equal(draw({}), true)
    draw({ machineCycle: 0 })
    for (let i = 0; i < 3; i++) assert.equal(draw({ machineCycle: 0 }), false)
    draw({ machineRobot: 0 })
    assert.equal(draw({ machineRobot: 0 }), false)
  } finally {
    release(state)
  }
})

test('animated wind only invalidates the light map when foliage can move', () => {
  const state = setup({
    ...m.preset(m.sceneIndex('A Fire in the Snow')),
    quality: 'Low', shadows: true, foliage: false,
  })
  const { renderer, s, rig, sim, device, output } = state
  const draw = (wind, settings = {}) => {
    device.log.draws.length = 0
    sim.time += 1 / 30
    renderer.render(output, rig, sim, { ...s, wind, ...settings }, 0)
    return device.log.draws.some(([vs]) => vs === 'shadowVS')
  }
  try {
    assert.equal(draw(0), true)
    for (const wind of [0.3, -0.8, 0.11]) assert.equal(draw(wind), false)
    assert.equal(draw(0.2, { sun: s.sun + 4 }), true)
    assert.equal(draw(0.3, { foliage: true }), true)
    assert.equal(draw(0.4, { foliage: true }), true)
  } finally {
    release(state)
  }
})

test('Low reuses the 1024px fixed bed while keeping animated casters and releases it on a profile change', () => {
  const state = setup({
    quality: 'Low', shadows: true, foliage: true, sway: 1, shrubs: 100, foreground: 1,
  })
  const { renderer, s, rig, sim, output, device } = state
  const draw = (time, changes = {}) => {
    device.log.draws.length = 0
    sim.time = time
    renderer.render(output, rig, sim, { ...s, ...changes }, 0)
    const count = (stage) => device.log.draws.filter(([vs]) => vs === stage)
      .reduce((n, [, , size, instances = 1]) => n + size * instances, 0)
    return { banks: count('shadowVS'), scans: count('scanSun') }
  }
  try {
    const first = draw(0)
    assert.equal(renderer.fixedShadow, undefined)
    assert.deepEqual(draw(0.01), { banks: 0, scans: 0 })
    assert.deepEqual(draw(0.16), first, 'splitting static and moving casters still covers the full light map')
    const bed = renderer.fixedShadow.texture
    assert.equal(bed.width, 1024)
    const moving = draw(0.32)
    assert.ok(moving.banks > 0 && moving.banks < first.banks / 2)
    assert.ok(moving.scans > 0 && moving.scans < first.scans / 2)
    assert.equal(renderer.fixedShadow.texture, bed)
    assert.deepEqual(draw(0.48, { quality: 'High' }), first)
    assert.ok(bed.disposed)
    assert.equal(renderer.fixedShadow, undefined)
    draw(0.61, { quality: 'High' })
    const large = renderer.fixedShadow.texture
    assert.equal(large.width, 3072)
    assert.deepEqual(draw(0.76), first)
    assert.ok(large.disposed)
    draw(0.91)
    const low = renderer.fixedShadow.texture
    assert.deepEqual(draw(0.96, { shadows: false }), { banks: 0, scans: 0 })
    assert.ok(low.disposed)
    assert.equal(renderer.fixedShadow, undefined)
  } finally {
    release(state)
  }
})

test('only Low secondary views use compact stone, preserving primary, sun, plants and photo geometry', () => {
  const state = setup({ ...m.preset(0), shadows: true, reflection: 100, foliageFilter: 0 })
  const { renderer, s, rig, sim, output, device } = state
  const scans = renderer.assets.scans
  const collision = m.fieldScans().indices.slice()
  const writes = []
  const upload = device.queue.writeBuffer
  device.queue.writeBuffer = (buffer, offset, data, ...args) => {
    if (buffer.usage & GPUBufferUsage.INDEX) writes.push({ buffer, data })
    upload(buffer, offset, data, ...args)
  }
  const render = (quality, camera = rig) => {
    renderer.shadowKey = ''
    device.log.draws.length = 0
    renderer.render(output, camera, sim, { ...s, quality }, 0)
    const rows = (vs) => device.log.draws.filter(([name]) => name === vs).map((r) => r.slice(2))
    const visible = rows('scanVS')
    const mirrorCount = renderer.field.views[1].draws.filter((d) => d.instances).length
    return { sun: rows('scanSun'), mirror: visible.slice(0, mirrorCount), main: visible.slice(mirrorCount) }
  }
  try {
    const full = render('High')
    assert.ok(full.main.length && full.mirror.length && full.sun.length)
    assert.deepEqual(render('Ultra'), full)
    const plan = m.photoPlan(output.width, output.height, { edge: 0, samples: 1, budget: 'Normal' })
    const photo = render('Low', rig.exposure(plan, m.photoSample(plan, 0, 0)))
    assert.deepEqual(photo.mirror, full.mirror)
    const prior = writes.length
    const low = render('Low')
    const { indices, ranges } = scans.reflection
    assert.ok(writes.findIndex((w) => w.buffer === indices) >= prior)
    const compact = writes.find((w) => w.buffer === indices).data
    assert.ok(compact instanceof Uint16Array && compact.byteLength % 4 === 0)
    const { meshes, indices: original } = m.fieldScans()
    assert.ok(compact.length < meshes[5].start / 2)
    assert.equal(ranges.size, 5)
    for (const mesh of meshes.slice(0, 5)) {
      const { start, length } = ranges.get(mesh.start)
      assert.ok(length > 0 && length < mesh.length && length % 3 === 0)
      const span = compact.subarray(start, start + length)
      assert.equal(span.length, length)
      assert.ok(span.every((index) => index >= mesh.base && index < mesh.base + mesh.count))
      for (let i = 0; i < length; i += 3) {
        const a = span[i], b = span[i + 1], c = span[i + 2]
        assert.ok(a !== b && b !== c && a !== c)
      }
    }
    assert.deepEqual(original, collision)
    assert.deepEqual(low.sun, full.sun)
    assert.deepEqual(low.main, full.main)
    const expected = full.mirror.map(([n, instances, start, ...args]) => {
      const range = ranges.get(start)
      return [range?.length ?? n, instances, range?.start ?? start, ...args]
    })
    assert.deepEqual(low.mirror, expected)
    sim.time += 1 / 30
    assert.deepEqual(render('Low').mirror, expected)
    assert.equal(writes.filter((w) => w.buffer === indices).length, 1)
    assert.deepEqual(render('High'), full)
  } finally {
    release(state)
  }
})

test('small Low views prime only foreground blocks and keep the same shaded order', () => {
  const state = setup({ ...m.preset(0), shadows: false, quality: 'Low' })
  const { renderer, rig, s } = state
  const bank = renderer.banks[0]
  const { bounds } = renderer.architecture
  try {
    const solids = renderer.counts[0]
    assert.equal(m.bankFill(0, 128 * 72, solids, 46), 'skip')
    assert.equal(m.bankFill(0, 429 * 241, solids, 46), 'foreground')
    assert.equal(m.bankFill(0, 429 * 241, solids, 27), 'full')
    assert.equal(m.bankFill(0, 1100 * 619, solids, 46), 'full')
    assert.equal(m.bankFill(1, 429 * 241, solids, 46), 'full')
    assert.equal(m.bankFill(2, 128 * 72, solids, 46), 'full')
    const span = (gaps) => gaps.reduce((sum, value, j) => sum + (j % 2 ? value : -value), 0)
    const contains = (gaps, from, to) => gaps.some((n, j) => !(j % 2) && n <= from && gaps[j + 1] >= to)
    for (const aspect of [16 / 9, 1, 9 / 16]) {
      rig.yaw += 0.27
      rig.update(aspect, s.fov, 0, s)
      const shaded = bank.project(bounds, s, rig.vp).slice()
      assert.deepEqual(bank.depthGaps, shaded)
      assert.deepEqual(bank.project(bounds, s, rig.vp, true), shaded)
      const foreground = bank.depthGaps.slice()
      assert.ok(span(foreground) > span(shaded))
      for (let i = 0; i < shaded.length; i += 2)
        assert.ok(contains(foreground, shaded[i], shaded[i + 1]), 'every primed triangle is shaded')
      assert.deepEqual(bank.project(bounds, { ...s, pattern: 'Helix' }, rig.vp, true), undefined)
      assert.equal(bank.depthGaps, undefined)
      assert.deepEqual(bank.project(bounds, s, rig.vp, true), shaded)
      assert.deepEqual(bank.depthGaps, foreground)
      assert.deepEqual(bank.project(bounds, s, rig.vp), shaded)
      assert.deepEqual(bank.depthGaps, shaded)
    }
  } finally {
    release(state)
  }
})

test('a reused local probe replaces all compact faces before a High frame or a Low photo', () => {
  const state = setup({
    ...m.preset(m.sceneIndex('The Two Operators')), orbCount: 0, sheetLocal: 1,
    quality: 'Low', shadows: false, model: 'Physical', reflection: 100,
  })
  const { renderer, rig, s, sim, output } = state
  const render = (quality, camera = rig) => {
    renderer.render(output, camera, sim, { ...s, quality }, 0)
    return renderer.curtainProbe.captured
  }
  try {
    assert.equal(render('Low'), 6)
    const probe = renderer.curtainProbe
    assert.equal(render('Low'), 1)
    assert.equal(render('High'), 6)
    assert.equal(renderer.curtainProbe, probe)
    assert.equal(render('High'), 1)
    assert.equal(render('Low'), 1)
    const plan = m.photoPlan(output.width, output.height, { edge: 0, samples: 1, budget: 'Large' })
    assert.equal(plan.stride, 1)
    const camera = rig.exposure(plan, m.photoSample(plan, 0, 0))
    assert.equal(render('Low', camera), 6)
    assert.equal(renderer.curtainProbe, probe)
  } finally {
    release(state)
  }
})

test('Low trims flight detail on moving pictures only and preserves the selected flock',()=>{
  const state = setup({...m.preset(0), birds:6, birdDetail:'Ultra hi-fi', shadows:false})
  const { renderer, s, rig, sim, output, device } = state
  const draw = (quality,birdDetail='Ultra hi-fi',camera=rig)=>{
    device.log.draws.length=0
    renderer.render(output,camera,sim,{...s,quality,birdDetail},0)
    const flock=device.log.draws.filter(([name])=>name==='birdVS')
    assert.ok(flock.length>0)
    const [,,vertices,count]=flock.at(-1)
    assert.equal(count,s.birds)
    return vertices
  }
  try{
    const full=draw('High')
    const low=draw('Low')
    assert.ok(low<full*0.4)
    assert.equal(draw('High','Hi-fi'),low)
    assert.ok(draw('Low','Lo-fi')<low)
    assert.equal(draw('Ultra'),full)
    const plan=m.photoPlan(output.width,output.height,{edge:0,samples:1,budget:'Normal'})
    assert.equal(draw('Low','Ultra hi-fi',rig.exposure(plan,m.photoSample(plan,0,0))),full)
    assert.equal(s.birdDetail,'Ultra hi-fi')
  }finally{release(state)}
})

test('the edge of a small pool reflection never shows the opposite edge', { skip: !process.env.CASCADE_DAWN }, async () => {
  const { create, globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
  const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode } = globals
  const gpu = create([])
  const device = await (await gpu.requestAdapter()).requestDevice()
  try {
    const pool = await readFile('src/gpu/pool.wgsl', 'utf8')
    const module = device.createShaderModule({ code: `
      @group(0) @binding(0) var mirror:texture_2d<f32>;
      @group(0) @binding(1) var linear:sampler;
      @group(0) @binding(2) var<storage,read_write> out:array<vec4f>;
      ${pool.match(/fn mirrorAt[\s\S]*?\n}/)[0]}
      @compute @workgroup_size(1) fn look() {
        out[0]=vec4f(mirrorAt(vec2f(.5,.002)),1.);
        out[1]=vec4f(mirrorAt(vec2f(.5,.998)),1.);
        out[2]=vec4f(mirrorAt(vec2f(.5)),1.);
      }` })
    // A red first row, a blue last row and green between.
    const size = 8
    const mirror = device.createTexture({ size: [size, size], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST })
    const texels = Uint8Array.from({ length: size * size * 4 }, (_, i) => {
      const row = Math.floor(i / 4 / size), hue = row === 0 ? 0 : row === size - 1 ? 2 : 1
      return i % 4 === hue || i % 4 === 3 ? 255 : 0
    })
    device.queue.writeTexture({ texture: mirror }, texels, { bytesPerRow: size * 4 }, [size, size])
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'look' } })
    const out = device.createBuffer({ size: 48, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size: 48, usage: B.MAP_READ | B.COPY_DST })
    const linear = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear' })
    const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
      { binding: 0, resource: mirror.createView() }, { binding: 1, resource: linear }, { binding: 2, resource: { buffer: out } },
    ] })
    const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.dispatchWorkgroups(1)
    pass.end()
    cmd.copyBufferToBuffer(out, 0, read, 0, 48)
    device.queue.submit([cmd.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const seen = [...new Float32Array(read.getMappedRange())]
    assert.deepEqual(seen, [1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1])
  } finally {
    device.destroy()
  }
})
