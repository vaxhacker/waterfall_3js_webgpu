import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceForAudit, m, setup } from './gpu-commands.mjs'

test('quality tiers use the order of the saved settings for every render size', () => {
  assert.equal(m.detail.length, m.gridSizes.length)
  for (const [tier, name] of m.detail.entries()) {
    assert.equal(m.qualityLevel[name], tier)
    for (const size of Object.values(m.gridSizes[tier])) assert.ok(Number.isSafeInteger(size) && size > 0)
  }
})

function close({ renderer, maps, output, device }) {
  renderer.destroy()
  maps.destroy()
  output.destroy()
  assert.equal(device.log.live, 0)
}

// Throw at a WebGPU call boundary, before allocation or submission.
// Every attempt runs against the same device so missing cleanup accumulates.
function interrupt(owner, method, when, run) {
  const make = owner[method]
  const error = Error(`interrupted ${method}`)
  owner[method] = function (...args) {
    if (when(...args)) throw error
    return make.apply(this, args)
  }
  try {
    assert.throws(run, error)
  } finally {
    owner[method] = make
  }
}

test('monitors and probes only see submitted scene data', () => {
  const state = setup()
  const { device, renderer, output, rig, sim, s } = state
  const draw = () => renderer.render(output, rig, sim, s, 0)
  function checkMonitors(expected) {
    const painted = []
    renderer.paintSky({ paint: () => painted.push('sky') }, rig)
    renderer.paintPool({ paint: () => painted.push('pool') })
    assert.deepEqual(painted, expected)
  }
  function unavailable() {
    checkMonitors([])
    assert.equal(renderer.windowFrame, undefined)
    assert.equal(renderer.sheetSize, undefined)
    assert.equal(renderer.readColorScope(), undefined)
    assert.equal(renderer.inspect({ x: 0.5, y: 0.5 }, output, rig, s, sim), undefined)
  }
  try {
    unavailable()
    draw()
    checkMonitors(['sky', 'pool'])
    assert.equal(renderer.windowFrame.time, sim.time)
    sim.time += 1
    interrupt(device.queue, 'submit', () => true, draw)
    // The previous camera buffer has already been overwritten. A waiting
    // monitor must keep its own picture until the next successful draw.
    unavailable()
    draw()
    checkMonitors(['sky', 'pool'])
    assert.equal(renderer.windowFrame.time, sim.time)
    assert.equal(renderer.sheetSize, renderer.windowFrame.mesh)
    renderer.releaseTargets()
    unavailable()
  } finally {
    close(state)
  }
})

test('interrupted shared uploads leave only the borrowed atlas', () => {
  const device = deviceForAudit()
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const open = m.Renderer.begin(device, 'bgra8unorm')
  const visit = () => open(maps, m.preset(0))
  try {
    interrupt(device, 'createTexture', spec => spec.label === 'Depth behind the falls', visit)
    assert.equal(device.log.live, 1, 'fallback textures')
    interrupt(device.queue, 'writeBuffer', buffer => buffer.usage & GPUBufferUsage.INDEX, visit)
    assert.equal(device.log.live, 1, 'mesh uploads')
    interrupt(device.queue, 'writeTexture', () => true, visit)
    assert.equal(device.log.live, 1, 'noise upload')
    visit().destroy()
    assert.equal(device.log.live, 1)
    assert.ok(!maps.disposed)
  } finally {
    maps.destroy()
  }
})

test('interrupted bank refresh keeps both previous passes until a successful retry', () => {
  const state = setup()
  const {
    renderer: { assets },
    device,
    maps,
  } = state
  const oldView = maps.createView()
  const newView = maps.createView()
  try {
    assets.bindBanks(oldView, oldView)
    const [surface, depth] = assets.bank.passes
    const refresh = () => assets.bindBanks(newView, oldView)
    interrupt(device, 'createBindGroup', spec => spec.label === 'Bank depth', refresh)
    assert.equal(assets.bankPass(), surface)
    assert.equal(assets.bankPass(true), depth)
    refresh()
    const [updated, updatedDepth] = assets.bank.passes
    assert.notEqual(updated, surface)
    assert.notEqual(updatedDepth, depth)
    refresh()
    assert.equal(assets.bankPass(), updated)
    assert.equal(assets.bankPass(true), updatedDepth)
  } finally {
    close(state)
  }
})

test('a failed terrain upload leaves the visible land and its key intact for a retry', () => {
  const state = setup({ foliage: false })
  const { s, renderer, device, rig, output, sim } = state
  const { stone, terrain } = renderer
  const planted = { ...s, foliage: true }
  const reshaped = { ...s, opening: 2.13 }
  const stillVisible = next => {
    assert.ok(renderer.matches(s))
    assert.ok(!renderer.matches(next))
    assert.equal(renderer.stone, stone)
    assert.ok(!stone.disposed)
    assert.equal(renderer.terrain, terrain)
    assert.equal(sim.terrain, terrain)
    renderer.render(output, rig, sim, s, 0)
  }
  try {
    interrupt(
      device.queue,
      'writeBuffer',
      buffer => buffer === stone,
      () => renderer.syncTerrain(reshaped, sim),
    )
    stillVisible(reshaped)
    interrupt(
      device,
      'createBuffer',
      spec => spec.usage & GPUBufferUsage.VERTEX,
      () => renderer.syncTerrain(planted, sim),
    )
    stillVisible(planted)
    renderer.syncTerrain(planted, sim)
    assert.ok(renderer.matches(planted))
    assert.ok(stone.disposed)
    renderer.render(output, rig, sim, planted, 0)
  } finally {
    close(state)
  }
})

test('interrupted camera setup releases the scene without retaining its partner', () => {
  const state = setup()
  const { device, renderer, output, rig, sim, s } = state
  const owned = device.log.live
  try {
    interrupt(
      device,
      'createBuffer',
      spec => spec.label === 'Reflection camera',
      () => renderer.partner(s, true),
    )
    assert.equal(device.log.live, owned)
    renderer.partner(s, true).destroy()
    assert.equal(device.log.live, owned)
    renderer.render(output, rig, sim, s, 0)
  } finally {
    close(state)
  }
})

test('interrupted attachment changes leak no textures and allow a retry', () => {
  const device = deviceForAudit()
  const targets = new m.RenderTargets()
  const size = {
    width: 640,
    height: 360,
    quality: 1,
    reflect: true,
    photo: false,
    halfReflections: false,
    rayScale: 1,
    scatter: true,
  }
  const prepare = () => targets.prepare(device, size)
  const stop = name => interrupt(device, 'createTexture', spec => spec.label === name, prepare)
  for (const name of ['Bed', 'Reflection depth', 'Horizontal bloom']) {
    stop(name)
    targets.release()
    assert.equal(device.log.live, 0, name)
  }
  prepare()
  size.reflect = false
  stop('Reflection depth')
  size.reflect = true
  const retry = prepare()
  assert.ok(Object.values(retry).every(image => !image.disposed))
  assert.equal(retry.mirror.width, 320)
  targets.release()
  assert.equal(device.log.live, 0)
})

test('interrupted wave grid setup releases both wave buffers and its upload buffers', () => {
  const device = deviceForAudit()
  const bed = device.createBuffer({ size: 4 })
  const make = () => new m.WaveGrid(device, 128, bed)
  try {
    interrupt(device, 'createBindGroup', () => true, make)
    assert.equal(device.log.live, 1)
    make().destroy()
    assert.equal(device.log.live, 1)
  } finally {
    bed.destroy()
  }
})

test('interrupted coverage allocation releases the first masks', () => {
  const device = deviceForAudit()
  const masks = () => new m.CoverageMaps(device, 640, 360, true)
  interrupt(device, 'createTexture', spec => spec.format === 'r8unorm', masks)
  assert.equal(device.log.live, 0)
  masks().destroy()
  assert.equal(device.log.live, 0)
})

test('a moving mask reuses the two zone textures and rebinds only when its matte changes', () => {
  const state = setup({ bloom: 55, sendBloomSky: 0, gradeFloor: 1 })
  const { renderer, rig, sim, device, output, s } = state
  const draw = maskBloom => renderer.render(output, rig, sim, { ...s, maskBloom }, 0)
  try {
    draw(0)
    const { dry, wet } = renderer.masks
    const zones = renderer.bindings
    const checkZones = matte => {
      const { sky, attachments } = renderer.bindings
      assert.equal(sky, zones.sky)
      assert.equal(attachments.camera.length, matte ? 4 : 3)
      assert.equal(attachments.camera[1].view.texture, dry)
      assert.equal(attachments.camera[2].view.texture, wet)
      if (matte) assert.equal(attachments.camera[3].view.texture, matte)
    }
    checkZones()
    const live = device.log.live
    interrupt(
      device,
      'createTexture',
      spec => spec.format === 'r8unorm',
      () => draw(70),
    )
    assert.equal(device.log.live, live, 'the failed allocation must retain both zone textures')
    assert.ok(!dry.disposed && !wet.disposed)
    draw(0)
    assert.equal(renderer.bindings, zones)
    for (let turn = 0; turn < 4; turn++) {
      draw(1)
      const masked = renderer.bindings
      const { matte } = renderer.masks
      assert.ok(matte)
      checkZones(matte)
      draw(100)
      assert.equal(renderer.bindings, masked)
      draw(0)
      assert.ok(matte.disposed)
      checkZones()
      assert.equal(device.log.live, live)
    }
  } finally {
    close(state)
  }
})

test('interrupted prop upload never caches or leaks half a mesh', () => {
  const device = deviceForAudit()
  const item = {
    id: 'test',
    instances: () => 1,
    geometry: { generate: () => ({ vertices: new Float32Array(24), indices: new Uint32Array([0, 1, 2]) }) },
  }
  const upload = data => device.createBuffer({ size: data.byteLength, label: data.constructor.name })
  const props = new m.PropPass(() => {}, upload, [item])
  const warm = () => props.warm({}, 1, () => {})
  interrupt(device, 'createBuffer', spec => spec.label === 'Uint32Array', warm)
  assert.equal(device.log.live, 0)
  warm()
  warm()
  assert.equal(device.log.live, 2)
  props.destroy()
  assert.equal(device.log.live, 0)
})

test('interrupted shadow resize leaves the original sun view usable', () => {
  const state = setup()
  const { device, renderer, output, rig, sim, s } = state
  try {
    renderer.render(output, rig, sim, s, 0)
    const shadow = renderer.shadow
    interrupt(
      device,
      'createTexture',
      spec => spec.label === 'Sun shadow depth',
      () => renderer.render(output, rig, sim, { ...s, shadows: !s.shadows }, 0),
    )
    assert.equal(shadow.disposed, false)
    renderer.render(output, rig, sim, s, 0)
    assert.equal(renderer.shadow, shadow)
  } finally {
    close(state)
  }
})

test('closing the same preview twice leaves the main scene and its shared resources alive', () => {
  const state = setup()
  const { device, renderer, output, rig, sim, s } = state
  try {
    const preview = renderer.preview(output.format, s)
    preview.destroy()
    const owned = device.log.live
    preview.destroy()
    assert.equal(device.log.live, owned)
    renderer.render(output, rig, sim, s, 0)
  } finally {
    close(state)
  }
})

test('a rejected opening plan releases the scene it allocated while waiting', async () => {
  const device = deviceForAudit()
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const format = 'bgra8unorm'
  const plan = m.startPlan(device, format)
  await plan.shared
  const error = Error('opening pipeline failed')
  const open = m.Renderer.overlap(device, format, { ...plan, shared: Promise.reject(error) })
  try {
    await assert.rejects(open(maps, m.preset(0)), error)
    assert.equal(device.log.live, 1, 'only the borrowed atlas remains')
    assert.equal(maps.disposed, false)
  } finally {
    maps.destroy()
  }
})

test('a missing fire texture releases the other target and a retry can draw', () => {
  const device = deviceForAudit()
  const pass = { vertex: { entryPoint: 'screen' } }
  const make = () => new m.FireMap(device, { lavaMap: pass, lavaBoxes: pass })
  interrupt(device, 'createTexture', spec => spec.label === 'Boxes of fire', make)
  assert.equal(device.log.live, 0)
  interrupt(device, 'createBindGroup', () => true, make)
  assert.equal(device.log.live, 0)
  const fire = make()
  fire.draw(device.createCommandEncoder(), { entries: [] })
  fire.destroy()
  assert.equal(device.log.live, 0)
})

test('a missing timestamp buffer releases the query set and resolve buffer', () => {
  const device = deviceForAudit()
  let queries = 0
  device.createQuerySet = () => {
    queries++
    return {
      destroy() {
        queries--
      },
    }
  }
  const make = () => new m.RenderTimer(device)
  interrupt(device, 'createBuffer', spec => spec.usage & GPUBufferUsage.MAP_READ, make)
  assert.equal(queries, 0)
  assert.equal(device.log.live, 0)
  make().dispose()
  assert.equal(queries, 0)
  assert.equal(device.log.live, 0)
})

test('a missing index buffer leaves the last complete tree roots until the next update', () => {
  const state = setup({ mangroves: 6, foliage: false })
  const { renderer, s, device } = state
  const draw = new m.TreeRootDraw(data =>
    device.createBuffer({ label: data.constructor.name, size: data.byteLength }),
  )
  const roots = new Float32Array(128)
  const update = rootSpread => draw.update({ ...s, rootSpread }, renderer.terrain, 'here', roots, 1, true)
  try {
    update(1)
    const { mesh, revision } = draw
    const live = device.log.live
    assert.ok(mesh)
    interrupt(
      device,
      'createBuffer',
      spec => spec.label === 'Uint32Array',
      () => update(1.25),
    )
    assert.equal(draw.mesh, mesh)
    assert.equal(draw.revision, revision)
    assert.equal(device.log.live, live)
    update(1.25)
    assert.notEqual(draw.mesh, mesh)
    assert.equal(draw.revision, revision + 1)
    assert.ok(mesh.vertices.disposed && mesh.indices.disposed)
    assert.equal(device.log.live, live)
  } finally {
    draw.destroy()
    close(state)
  }
})

test('a mapped root upload can fail midway and retry without losing the visible pair', () => {
  const state = setup({ mangroves: 6, foliage: false })
  const { renderer, output, rig, sim, s, device } = state
  const make = device.createBuffer
  try {
    renderer.render(output, rig, sim, s, 0)
    // Use the real upload callback. An exception inside it happens before
    // the allocation group can register the new buffer for cleanup.
    const draw = renderer.objects.treeRoots
    const palms = new Float32Array(128)
    const update = rootSpread => draw.update({ ...s, rootSpread }, renderer.terrain, 'here', palms, 1, true)
    let spread = 1
    update(spread)
    const live = device.log.live
    for (const role of ['VERTEX', 'INDEX']) {
      for (const method of ['getMappedRange', 'unmap']) {
        const { mesh, revision } = draw
        const error = Error(`interrupted ${role} ${method}`)
        device.createBuffer = spec => {
          const buffer = make.call(device, spec)
          if (spec.usage & GPUBufferUsage[role]) buffer[method] = () => { throw error }
          return buffer
        }
        spread += 0.125
        assert.throws(() => update(spread), error)
        device.createBuffer = make
        assert.equal(draw.mesh, mesh)
        assert.equal(draw.revision, revision)
        assert.equal(device.log.live, live)
        assert.ok(draw.growing)
        update(spread)
        assert.equal(draw.revision, revision + 1)
        assert.ok(mesh.vertices.disposed && mesh.indices.disposed)
        assert.equal(draw.growing, false)
        assert.equal(device.log.live, live)
      }
    }
  } finally {
    device.createBuffer = make
    close(state)
  }
})

test('a failed moss view releases the texture created for it', () => {
  const device = deviceForAudit()
  const create = device.createTexture.bind(device)
  device.createTexture = spec => {
    const texture = create(spec)
    texture.createView = () => {
      throw Error('interrupted moss texture view')
    }
    return texture
  }
  assert.throws(() => new m.MossCoat(device, {}, 1), /interrupted moss texture view/)
  assert.equal(device.log.live, 0)
})

test('moss binding failures release owned buffers but keep the scene texture in a preview', () => {
  const device = deviceForAudit()
  const make = scene => new m.MossCoat(device, {}, 1, scene)
  const scene = make()
  try {
    const before = device.log.live
    interrupt(
      device,
      'createBindGroup',
      () => true,
      () => make(scene),
    )
    assert.equal(device.log.live, before)
    scene.tiles.view.texture.use()
    const window = make(scene)
    assert.equal(window.tiles, scene.tiles)
    window.destroy()
    scene.tiles.view.texture.use()
    interrupt(
      device,
      'createBuffer',
      spec => spec.label === 'Moss in the mirror',
      () => make(),
    )
    assert.equal(device.log.live, before)
    interrupt(
      device,
      'createBindGroup',
      () => true,
      () => make(),
    )
    assert.equal(device.log.live, before)
  } finally {
    scene.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('switching moss quality keeps the live scene through failed creation and upload', () => {
  const state = setup({ mossKind: 'Cushion', mossCover: 2 })
  const { device, renderer, s, sim } = state
  const { objects } = renderer
  const update = quality =>
    objects.coat(device.createCommandEncoder(), {
      s,
      sim,
      quality,
      shows: (_, active) => active,
      opening: true,
    })
  try {
    update(0)
    const first = objects.moss
    assert.ok(first)
    const before = device.log.live
    const unchanged = () => {
      assert.equal(objects.moss, first)
      first.tiles.view.texture.use()
      assert.equal(device.log.live, before)
    }
    interrupt(
      device,
      'createBuffer',
      spec => spec.label === 'Moss in the mirror',
      () => update(2),
    )
    unchanged()
    interrupt(
      device.queue,
      'writeBuffer',
      buffer => buffer.label === 'Moss in the camera',
      () => update(2),
    )
    unchanged()
    update(2)
    assert.equal(objects.moss.quality, 2)
    assert.ok(first.tiles.view.texture.disposed)
    assert.equal(device.log.live, before)
  } finally {
    close(state)
  }
})

test('interrupted moss drawing bindings release both shared and per-view buffers', () => {
  const device = deviceForAudit()
  interrupt(
    device,
    'createBindGroup',
    () => true,
    () => new m.MossStrands(device, {}, {}, [{}], {}),
  )
  assert.equal(device.log.live, 0)
})

test('a failed reflection resize preserves the old cube and retires every partial face', () => {
  const device = deviceForAudit()
  const original = new m.LocalReflection(device, 64)
  const create = () => m.LocalReflection.resize(device, original, 128)
  const baseline = device.log.live
  try {
    interrupt(device, 'createTexture', spec => spec.label === 'Mirror visibility', create)
    assert.equal(device.log.live, baseline, 'face textures')
    let remaining = 5
    interrupt(device, 'createBuffer', spec => spec.label === 'Reflection viewpoint' && !--remaining, create)
    assert.equal(device.log.live, baseline, 'viewpoint buffers')
    let groups = 14
    interrupt(device, 'createBindGroup', () => !--groups, create)
    assert.equal(device.log.live, baseline, 'mip bindings')
    assert.equal(m.LocalReflection.resize(device, original, 64), original)
    const resized = create()
    assert.equal(device.log.live, baseline, 'old cube released')
    assert.equal(m.LocalReflection.resize(device, resized, 0), undefined)
  } finally {
    original.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('interrupted dye setup releases the atlas and the first buffer', () => {
  const device = deviceForAudit()
  const dye = () => new m.DyeAtlas(device, 192)
  interrupt(device, 'createBuffer', spec => spec.label === 'Dye eddies', dye)
  assert.equal(device.log.live, 0, 'dye')
  dye().destroy()
  assert.equal(device.log.live, 0)
})

test('an interrupted wet stone uniform allocation releases both textures', () => {
  const device = deviceForAudit()
  const wet = () => new m.WetFilm(device, 64)
  interrupt(device, 'createBuffer', spec => !!(spec.usage & GPUBufferUsage.UNIFORM), wet)
  assert.equal(device.log.live, 0, 'wet stone')
  wet().destroy()
  assert.equal(device.log.live, 0)
})

test('the wet stone meter can retry after an interrupted summary readback allocation', async () => {
  const device = deviceForAudit()
  const sim = new m.Simulation()
  const chain = new m.Sidechain(() => undefined)
  const s = { ...m.defaults, patternMix: 100, patternRate: 2, audioGlueMix: 15, audioGlueSource: 20 }
  chain.syncWater(sim, s)
  assert.ok(chain.listens(24))
  const bed = device.createBuffer({ size: 256 * 256 * 4, usage: GPUBufferUsage.STORAGE })
  const grid = new m.WaveGrid(device, 128, bed)
  const film = new m.WetFilm(device, 64)
  const draw = () => {
    const cmd = device.createCommandEncoder()
    film.advance(cmd, grid, s, sim, 1, false)
    device.queue.submit([cmd.finish()])
    film.submitted()
  }
  try {
    const live = device.log.live
    interrupt(device, 'createBuffer', spec => !!(spec.usage & GPUBufferUsage.MAP_READ), draw)
    assert.equal(device.log.live, live)
    draw()
    assert.equal(device.log.waveCopies.at(-1).bytes, 12)
    await Promise.resolve()
  } finally {
    film.destroy()
    grid.destroy()
    bed.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('a mist volume can retry when the sampler or shade allocation fails', () => {
  const device = deviceForAudit()
  const make = () => new m.MistVolume(device)
  interrupt(device, 'createSampler', spec => spec.label === 'Mist billows', make)
  assert.equal(device.log.live, 0, 'billows')
  interrupt(device, 'createTexture', spec => spec.label === 'Mist shade and bursts', make)
  assert.equal(device.log.live, 0, 'mist shade')
  make().destroy()
  assert.equal(device.log.live, 0)
})

test('a failed mist binding releases the frame and volume for that view', () => {
  const device = deviceForAudit()
  const mist = new m.MistVolume(device)
  const live = device.log.live
  const plan = { work: {} }
  const view = () => mist.grid(plan, 1, 1)
  try {
    interrupt(device, 'createBindGroup', spec => spec.layout === plan.work, view)
    assert.equal(device.log.live, live)
    const { frame, volume } = view()
    volume.destroy()
    frame.destroy()
  } finally {
    mist.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('a slide publishes its key only after the stone, faces and bed reach the device', () => {
  const state = setup({ slideRun: 3.2, slideSteps: 3, riverEnabled: false, foliage: false })
  const { device, renderer, sim, s } = state
  const sync = settings => renderer.syncTerrain(settings, sim, undefined, true)
  const live = device.log.live
  try {
    for (const label of ['Water on the rock, faces', 'Rock under the falls', 'Rock under the falls, faces']) {
      interrupt(
        device.queue,
        'writeBuffer',
        buffer => buffer.label === label,
        () => sync(s),
      )
      assert.equal(device.log.live, live, label)
      assert.equal(renderer.slide, undefined)
    }
    interrupt(
      device.queue,
      'writeBuffer',
      buffer => buffer === renderer.bed,
      () => sync(s),
    )
    assert.equal(device.log.live, live, 'first ground upload')
    sync(s)
    const { slide, terrain } = renderer
    const { revision, table, support } = slide
    const owned = device.log.live
    const next = { ...s, slideRun: 4.2 }
    for (const matches of [
      buffer => buffer.label === 'Rock under the falls, faces',
      buffer => buffer === renderer.bed,
    ]) {
      interrupt(device.queue, 'writeBuffer', matches, () => sync(next))
      sync(s)
      assert.equal(device.log.live, owned)
      assert.equal(renderer.terrain, terrain)
      assert.equal(sim.terrain, terrain)
      assert.equal(slide.revision, revision)
      assert.equal(slide.support.vertices, support.vertices)
      assert.ok(!support.vertices.disposed && !support.indices.buffer.disposed)
    }
    sync(next)
    assert.equal(renderer.slide.table, table, 'same water bindings')
    assert.equal(slide.revision, revision + 1)
    assert.ok(support.vertices.disposed && support.indices.buffer.disposed)
    assert.notEqual(renderer.terrain, terrain)
    assert.equal(sim.terrain, renderer.terrain)
    assert.equal(device.log.live, owned)
  } finally {
    close(state)
  }
})

test('a paused slide retries both the flow table and wet vertices after an interrupted write', () => {
  const state = setup({ slideRun: 3.2, slideSteps: 3, riverEnabled: false, foliage: false })
  const { device, renderer, sim, s } = state
  try {
    renderer.syncTerrain(s, sim)
    const { slide } = renderer
    const update = () => slide.update(3, 1)
    for (const target of [slide.table, slide.support.vertices]) {
      const blocked = () => interrupt(device.queue, 'writeBuffer', buffer => buffer === target, update)
      blocked()
      blocked()
    }
    update()
    const write = device.queue.writeBuffer
    device.queue.writeBuffer = () => assert.fail('No uploads after a successful paused draw')
    try {
      update()
    } finally {
      device.queue.writeBuffer = write
    }
  } finally {
    close(state)
  }
})

test('boulder placement retries interrupted shape, instance and terrain uploads', () => {
  const preset = m.preset(m.presets.findIndex(p => p.name === 'Milkweed at Noon'))
  const state = setup({ ...preset, rocks: '' })
  const { device, renderer, sim, s } = state
  const sync = settings => renderer.syncTerrain(settings, sim, undefined, true)
  const pile = turn => ({ ...s, rocks: m.writeRocks([{ shape: 'Round', material: 'Slate', turn }]) })
  try {
    sync(s)
    const empty = renderer.terrain
    const before = device.log.live
    const first = pile(0)
    for (const label of ['Placed rock shapes', 'Placed rock faces', 'Placed rocks']) {
      interrupt(
        device.queue,
        'writeBuffer',
        buffer => buffer.label === label,
        () => sync(first),
      )
      assert.equal(renderer.terrain, empty)
      assert.equal(device.log.live, before)
    }
    sync(first)
    const { terrain, stones } = renderer
    const { revision } = stones
    const next = pile(2)
    for (const target of [stones.instances, renderer.bed]) {
      interrupt(
        device.queue,
        'writeBuffer',
        buffer => buffer === target,
        () => sync(next),
      )
      assert.equal(stones.revision, revision)
      assert.equal(renderer.terrain, terrain)
      assert.equal(sim.terrain, terrain)
      sync(first)
      assert.equal(stones.revision, revision)
    }
    sync(next)
    assert.equal(stones.revision, revision + 1)
    assert.notEqual(renderer.terrain, terrain)
    assert.equal(sim.terrain, renderer.terrain)
    const live = device.log.live
    interrupt(
      device,
      'createBuffer',
      spec => spec.usage & GPUBufferUsage.INDEX,
      () => stones.refined(0, false),
    )
    assert.equal(device.log.live, live)
    stones.refined(0, false)
    assert.equal(device.log.live, live + 2)
  } finally {
    close(state)
  }
})
