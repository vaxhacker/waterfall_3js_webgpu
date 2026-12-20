import assert from 'node:assert/strict'
import { m, deviceForAudit } from './gpu-commands.mjs'

// Run from the checkout being studied. This enumerates settings, then records
// CPU-side command descriptions. No WebGPU device or driver is timed here.
const MiB = 1024 * 1024
const mib = (n) => Number((n / MiB).toFixed(2))
const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]
const scenes = m.presets.map((_, i) => m.preset(i))
const keys = scenes.map(m.fieldKey)
const changed = (from, to) => m.fieldKey(m.morph(from, to, 0.5, false)) !== m.fieldKey(from)
const exits = m.tours.flatMap((tour) => tour.cues.flatMap((cue, i) => {
  const next = tour.cues[i + 1] ?? (tour.loop ? tour.cues[0] : undefined)
  if (!next) return []
  const a = m.cueSettings(cue, scenes[0])
  const b = m.cueSettings(next, scenes[0])
  return [{ hold: cue.hold, morph: cue.mode.endsWith('morph'), changed: changed(a, b),
    same: m.fieldKey(a) === m.fieldKey(b) }]
}))
console.log('Catalog and tour survey', {
  presets: scenes.length,
  uniqueMeshes: new Set(keys).size,
  distinctNeighbors: keys.filter((key, i) => key !== keys[(i + 1) % keys.length]).length,
  changedMidMorph: scenes.filter((s, i) => changed(s, scenes[(i + 1) % scenes.length])).length,
  hiddenPlants: scenes.filter((s) => !s.foliage).length,
  zeroHemp: scenes.filter((s) => s.foliage && !s.hemp).length,
  props: scenes.filter((s) => m.sceneProps.some((p) => p.instances(s) > 0)).length,
  generatedProps: scenes.filter((s) => m.sceneProps.some((p) => p.geometry.generate && p.instances(s) > 0)).length,
  tours: m.tours.length,
  exits: exits.length,
  morphs: exits.filter((e) => e.morph).length,
  changedDuringMorph: exits.filter((e) => e.morph && e.changed).length,
  noHold: exits.filter((e) => !e.hold).length,
  noHoldDistinctMeshes: exits.filter((e) => !e.hold && !e.same).length,
})

const scene = (name) => {
  const index = m.sceneIndex(name)
  assert.ok(index >= 0, name)
  return { ...scenes[index], quality: 'High', size: '1080p', hdr: false }
}
const a = 'Rain on the Desktop'
const b = 'Space Two'
if (process.argv.includes('--cpu')) {
  const names = ['Hidden Sanctuary', 'Golden Hour', a, b, 'Grand Canyon · The Lost Spillway']
  const rows = Object.fromEntries(names.map((name) => [name, { cold: [], hit: [], small: [] }]))
  for (let round = 0; round < 3; round++) {
    const cache = new m.LandscapeCache()
    let previous
    for (const name of names) {
      const s = scene(name)
      const row = rows[name]
      const start = performance.now()
      const data = cache.read(s)
      const loaded = performance.now()
      const second = cache.read(s)
      const cached = performance.now()
      const small = cache.read(s, true)
      const end = performance.now()
      assert.equal(second, data)
      assert.notEqual(data.vertices.buffer, small.vertices.buffer)
      row.cold.push(loaded - start)
      row.hit.push(cached - loaded)
      row.small.push(end - cached)
      row.packed = mib(data.vertices.byteLength)
      row.reserved = mib(data.vertices.buffer.byteLength)
      row.prior = previous ? cache.has(previous) : null
      previous = s
      await new Promise((done) => setTimeout(done, 200))
    }
    cache.dispose()
  }
  console.log('Node', process.version, 'CPU medians in ms, vertex storage in MiB, three passes')
  console.table(Object.fromEntries(Object.entries(rows).map(([name, row]) => [name, {
    cold: median(row.cold).toFixed(1),
    hit: median(row.hit).toFixed(3),
    small: median(row.small).toFixed(1),
    packed: row.packed,
    reserved: row.reserved,
    priorInCache: row.prior,
  }])))
}

// Count requested payload only. Exclude the canvas and shared material atlas,
// driver alignment, staging copies, shader storage and deferred reclamation.
function inspect(device) {
  let live = 0
  let current
  const bytes = (format) => format === 'rgba16float' ? 8 : 4
  function watch(handle, n) {
    live += n
    current.allocated += n
    const destroy = handle.destroy
    handle.destroy = () => {
      if (!handle.disposed) live -= n
      destroy.call(handle)
    }
    return handle
  }
  const buffer = device.createBuffer
  device.createBuffer = (spec) => {
    if (spec.mappedAtCreation && spec.usage & GPUBufferUsage.VERTEX) current.mapped += spec.size
    return watch(buffer(spec), spec.size)
  }
  const texture = device.createTexture
  device.createTexture = (spec) => {
    const [w, h, layers = 1] = spec.size
    let n = 0
    for (let i = 0; i < (spec.mipLevelCount ?? 1); i++)
      n += Math.max(1, w >> i) * Math.max(1, h >> i) * layers * bytes(spec.format)
    return watch(texture(spec), n)
  }
  const write = device.queue.writeBuffer
  device.queue.writeBuffer = (buf, start, data, offset = 0, count = data.length - offset) => {
    if (buf.usage & GPUBufferUsage.VERTEX) {
      current.writes += count * data.BYTES_PER_ELEMENT
      current.largest = Math.max(current.largest, count * data.BYTES_PER_ELEMENT)
    }
    write(buf, start, data, offset, count)
  }
  const encoder = device.createCommandEncoder
  device.createCommandEncoder = () => {
    const cmd = encoder()
    const pass = cmd.beginRenderPass
    cmd.beginRenderPass = (...args) => {
      current.passes++
      return pass(...args)
    }
    cmd.copyTextureToTexture = (source, _destination, [w, h]) => {
      current.copies += w * h * bytes(source.texture.format)
    }
    return cmd
  }
  const pipeline = device.createRenderPipeline
  device.createRenderPipeline = (descriptor) => {
    current.pipelines++
    return pipeline(descriptor)
  }
  device.createRenderPipelineAsync = async (descriptor) => device.createRenderPipeline(descriptor)
  return async (action) => {
    current = { allocated: 0, mapped: 0, writes: 0, largest: 0, copies: 0, passes: 0, pipelines: 0 }
    device.log.draws.length = 0
    await action()
    const bank = device.log.draws.filter(([v]) => v === 'rockVS' || v === 'shadowVS')
    return {
      passes: current.passes,
      draws: device.log.draws.length,
      bankVertices: bank.reduce((sum, [, , n]) => sum + n, 0),
      pipelines: current.pipelines,
      copied: mib(current.copies),
      mapped: mib(current.mapped),
      queued: mib(current.writes),
      maxWrite: mib(current.largest),
      allocated: mib(current.allocated),
      live: mib(live),
    }
  }
}

const device = deviceForAudit()
const maps = device.createTexture({ size: [2048, 2048, 24], format: 'rgba8unorm' })
const output = (side) => device.createTexture({ size: [side, side * 9 / 16], format: 'bgra8unorm' })
const hd = output(1920)
const uhd = output(3840)
const count = inspect(device)
const stage = new m.Stage()
const start = scene(a)
const target = scene(b)
const mix = new m.Crossfader({ index: m.sceneIndex(a), settings: start }, m.sceneIndex(b))
const rows = {}
const draw = (surface, settings) => {
  stage.camera.update(16 / 9, settings.fov, 0, settings)
  stage.draw(surface, settings, 0, 0, 0)
}
try {
  rows.open = await count(() => {
    stage.attach(new m.Renderer(device, hd.format, maps, start))
    stage.camera.frame(start)
    stage.sim.paused = true
    draw(hd, start)
  })
  rows.single = await count(() => draw(hd, start))
  // Simulate a completed CPU prefetch. The two versions differ in when
  // they perform the hidden upload if a paused strip does not redraw.
  m.landscapes.read(target)
  rows.endpoint = await count(() => {
    stage.scrub(mix.frame())
    draw(hd, start)
  })
  rows.paused = await count(() => {
    for (let i = 0; i < 80; i++) stage.warmHidden?.()
  })
  for (const [label, p, texture] of [
    ['blend', 0.25, hd], ['reverse', 0.75, hd], ['blend4K', 0.7, uhd], ['steady4K', 0.6, uhd],
  ]) {
    rows[label] = await count(() => {
      mix.seek(p)
      const frame = mix.frame()
      stage.scrub(frame)
      draw(texture, frame.settings)
    })
  }
  rows.leaveAB = await count(() => {
    stage.cancel()
    draw(uhd, target)
  })
  rows.cut = await count(() => {
    stage.renderer.clear()
    stage.sim.clear()
    stage.camera.frame(start)
    draw(uhd, start)
  })
  rows.smaller = await count(() => {
    stage.renderer.clear()
    stage.sim.clear()
    stage.camera.frame(target)
    draw(uhd, target)
  })
} finally {
  rows.destroy = await count(() => stage.destroy())
  maps.destroy()
  hd.destroy()
  uhd.destroy()
}
console.log('Renderer command audit, High SDR. Bytes shown in MiB')
console.table(rows)
assert.equal(device.log.live, 0)
assert.equal(rows.destroy.live, 0)
