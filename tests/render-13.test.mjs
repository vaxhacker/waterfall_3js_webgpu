import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Matrix4 } from 'three'
import { deviceForAudit, globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

function close({ renderer, maps, output, device }) {
  renderer.destroy()
  maps.destroy()
  output.destroy()
  assert.equal(device.log.live, 0)
}

test('only wholly fixed stone can leave a camera draw or enter the stable sun map', () => {
  const s = { ...m.preset(0), space: 'Gorge', pattern: 'None', look: 'Photorealistic' }
  const n = 384 * 24
  const data = new Float32Array((n * 5 + 3) * 8)
  for (let i = 0; i < data.length / 8; i++) {
    data[i * 8] = i < n || i >= n * 2 ? 3 : 0
    data[i * 8 + 1] = i < n * 2 ? -0.1 : 0.1
    data[i * 8 + 2] = 0.5
    if (i >= n * 2 && i < n * 3) data[i * 8 + 6] = 20
    if (i >= n * 3 && i < n * 4) data[i * 8 + 7] = -1
  }
  // Respect the architecture boundary, a partial final block and a
  // single moving vertex in each otherwise static neighbouring block.
  const bounds = m.bankBounds(data, n * 5 + 3)
  const camera = new m.BankView(false)
  const mirror = new m.BankView(true)
  const vp = new Matrix4()
  assert.deepEqual(m.fixedBanks(bounds), [0, 2 * n, 4 * n, 5 * n])
  assert.deepEqual(camera.project(bounds, s, vp), [0, n, 4 * n, 5 * n])
  assert.deepEqual(mirror.project(bounds, s, vp), [0, 2 * n, 4 * n, 5 * n])
  assert.equal(camera.project(bounds, { ...s, pattern: 'Helix' }, vp), undefined)
  assert.equal(camera.project(bounds, { ...s, look: 'PlayStation' }, vp), undefined)
  assert.equal(camera.project(bounds, { ...s, space: 'Vortex' }, vp), undefined)
  vp.makeTranslation(-3, 0, 0)
  assert.deepEqual(camera.project(bounds, s, vp), [n, 2 * n])
  const moving = data.slice()
  moving[6] = 1
  const restricted = m.bankBounds(moving, 2 * n)
  assert.deepEqual(m.fixedBanks(restricted), [384, 2 * n])
})

test('a still mirror camera keeps blocks revealed by changing the flood or tide', () => {
  const s = { ...m.preset(0), space: 'Gorge', pattern: 'None', look: 'Photorealistic',
    hardFloor: false, orreryEnabled: false, floodEnabled: false }
  const vp = new Matrix4()
  const mirror = new m.BankView(true)
  const n = 384 * 24
  const bounds = new Float32Array(6 * 24)
  for (let k = 0; k < bounds.length; k += 6) bounds.set([-.1, 1.4, .4, .1, 1.5, .6], k)
  assert.deepEqual(mirror.project(bounds, s, vp), [0, n])
  const raised = { ...s, floodEnabled: true, floodBase: .65, floodPulse: 0 }
  assert.deepEqual(mirror.project(bounds, raised, vp), [])
  assert.deepEqual(mirror.project(bounds, { ...raised, hardFloor: true }, vp), [0, n])
  for (let k = 0; k < bounds.length; k += 6) bounds.set([-.1, -.12, .4, .1, -.07, .6], k)
  const tide = { ...s, orreryEnabled: true, orreryTide: .3 }
  assert.deepEqual(mirror.project(bounds, tide, vp), [])
  assert.deepEqual(mirror.project(bounds, s, vp), [0, n])
})

test('every skipped triangle on a moving camera and its reflection lies beyond a clip plane', () => {
  const s = m.preset(0)
  const { vertices, architecture, terrain } = m.landscapes.read(s)
  const rig = new m.CameraRig()
  rig.frame(s)
  rig.arrival = s.settle
  const views = [new m.BankView(false), new m.BankView(true)]
  const omitted = [0, 0]
  for (const aspect of [16 / 9, 1, 9 / 16]) {
    rig.yaw += 0.17
    rig.update(aspect, s.fov, 0, s, terrain)
    const e = Float32Array.from(rig.vp.elements)
    for (const [mirror, view] of views.entries()) {
      const gaps = view.project(architecture.bounds, s, rig.vp)
      for (let k = 0; k < gaps.length; k += 2) {
        const start = gaps[k], stop = gaps[k + 1]
        assert.ok(start % 3 === 0 && stop % 3 === 0 && stop <= architecture.start)
        omitted[mirror] += stop - start
        for (let index = start; index < stop; index += 3) {
          // Independent homogeneous clip-space test on the actual
          // vertices. A shared bit rejects the whole triangle.
          let shared = 127
          for (let v = index * 8; v < (index + 3) * 8; v += 8) {
            const x = vertices[v], y = vertices[v + 1] * (mirror ? -1 : 1), z = vertices[v + 2]
            const u = x * e[0] + y * e[4] + z * e[8] + e[12]
            const t = x * e[1] + y * e[5] + z * e[9] + e[13]
            const d = x * e[2] + y * e[6] + z * e[10] + e[14]
            const w = x * e[3] + y * e[7] + z * e[11] + e[15]
            shared &= (u < -w) | ((u > w) << 1) | ((t < -w) << 2) | ((t > w) << 3) |
              ((d < 0) << 4) | ((d > w) << 5) | ((mirror && y > 0) << 6)
            if (vertices[v + 6] || vertices[v + 7] < 0) assert.fail('deformed vertex culled')
          }
          if (!shared) assert.fail(`potentially visible triangle skipped at vertex ${index}`)
        }
      }
    }
  }
  assert.ok(omitted.every((n) => n > 0))
})

for (const lipRocks of [0, 92]) {
  test(`a paused outlet switch updates the rush shadows and mirror with lip rocks at ${lipRocks}%`, () => {
    const state = setup({ ...m.preset(0), quality: 'High', shadows: true, reflection: 100, lipRocks })
    const { s, output, rig, sim, device, renderer } = state
    const draw = (sideJets) => {
      device.log.draws.length = device.log.uniforms.length = 0
      renderer.render(output, rig, sim, { ...s, sideJets }, 0)
      const frames = device.log.uniforms.filter((a) => a.length === globalsLength)
      assert.equal(frames.length, 2)
      for (const u of frames) assert.equal(readGlobal(u, 'plunging')[2], Number(!sideJets))
      return device.log.draws.some(([vs]) => vs === 'scanSun')
    }
    try {
      assert.ok(draw(0.57))
      // Only a raised run cuts a notch. Once the setting falls below
      // a quarter, the sides of that notch narrow with the flow.
      assert.ok(!draw(0.25))
      assert.equal(draw(0.2), lipRocks > 0)
      assert.ok(!draw(0.2))
      assert.ok(draw(0))
      assert.ok(!draw(0))
      assert.ok(draw(0.57))
    } finally {
      close(state)
    }
  })
}

test('a moving wind route follows the plant shadow clock while the visible wind stays current', () => {
  const scene = m.presets.findIndex((p) => p.name === 'Bamboo Downpour')
  assert.ok(scene >= 0)
  const state = setup({ ...m.preset(scene), quality: 'High', shadows: true })
  const { s, output, rig, sim, device, renderer } = state
  const draw = (time, wind, steps = 1, change = {}) => {
    sim.time = time
    device.log.draws.length = device.log.uniforms.length = 0
    renderer.render(output, rig, sim, { ...s, wind, ...change }, steps)
    const global = device.log.uniforms.find(u => u.length === globalsLength)
    assert.equal(readGlobal(global, 'physics')[1], Math.fround(wind))
    return device.log.draws.some(([vs]) => vs === 'scanSun')
  }
  try {
    assert.ok(s.routes.wind)
    assert.ok(draw(.001, .8))
    assert.ok(!draw(.017, .805))
    assert.ok(!draw(.034, .81))
    assert.ok(draw(.051, .815), 'next plant shadow tick')
    assert.ok(!draw(.062, .83))
    assert.ok(draw(.074, .845), 'measure cumulative change from the last depth pass')
    assert.ok(draw(.08, 1.7), 'a sudden gust is immediate')
    assert.ok(draw(.085, 1.701, 1, { flow: s.flow + 1 }), 'flow still changes plant depth')
    assert.ok(draw(.09, 1.702, 1, { routes: {} }), 'manual wind change')
    assert.ok(draw(.09, 1.703, 0), 'edit without a simulation step')
    sim.paused = true
    assert.ok(draw(.09, 1.704, 0))
    assert.ok(!draw(.09, 1.704, 0))
  } finally {
    close(state)
  }
})

test('a paused change to the falls redraws the shadows of the plants it moves', () => {
  // Without a free rim, only the plants move as the water freezes.
  const state = setup({ ...m.preset(0), quality: 'High', shadows: true, riverEnabled: true, riverLinked: false })
  const { s, output, rig, sim, device, renderer } = state
  const draw = (change) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, ...change }, 0)
    return device.log.draws.some(([vs]) => vs === 'scanSun')
  }
  try {
    for (const change of [{ flow: s.flow + 5 }, { freeze: 60 }, { fallSpread: s.fallSpread + 0.4 }, { impactWidth: 1.6 }]) {
      draw({})
      assert.ok(!draw({}))
      assert.ok(draw(change), Object.keys(change)[0])
      draw({ foliage: false })
      assert.ok(!draw({ ...change, foliage: false }))
    }
  } finally {
    close(state)
  }
})

test('only an edited rocky lip adds a raised run to falls without a river', () => {
  const state = setup({ ...m.preset(0), quality: 'High', shadows: true, foliage: false, riverEnabled: false })
  const { s, output, rig, sim, device, renderer } = state
  const draw = (change) => {
    device.log.uniforms.length = 0
    renderer.render(output, rig, sim, { ...s, ...change }, 0)
    const block = device.log.uniforms.find(u => u.length === globalsLength)
    return readGlobal(block, 'channel')[0]
  }
  try {
    assert.equal(Math.abs(draw({})), 0)
    assert.ok(draw({ lipRocks: 92 }) < -3)
    assert.equal(Math.abs(draw({ lipRocks: 0 })), 0)
    assert.equal(draw({ riverEnabled: true, riverLength: 16 }), 16)
    assert.equal(draw({ riverEnabled: true, riverLength: 16, lipRocks: 92 }), 16)
  } finally {
    close(state)
  }
})

test('the short run and its rim stones cast new shadows as side streams narrow, freeze or stop', () => {
  const state = setup({ ...m.preset(0), quality: 'High', shadows: true, foliage: false, riverEnabled: false, lipRocks: 92 })
  const { s, output, rig, sim, device, renderer } = state
  const draw = (change) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, ...change }, 0)
    return device.log.draws.some(([vs]) => vs === 'shadowVS')
  }
  try {
    assert.ok(draw({}))
    assert.ok(!draw({ sideJets: 0.25 }))
    for (const change of [{ sideJets: 0.2 }, { freeze: 60 }, { fallGather: 50 }, { flow: 0 }]) {
      assert.ok(draw(change), Object.keys(change)[0])
      assert.ok(!draw(change))
      assert.ok(draw({}))
    }
  } finally {
    close(state)
  }
})

test('a moving sun, a scene cut and disabled shadows retire the fixed depth image', () => {
  const state = setup({ quality: 'High', shadows: true, sway: 1, foliage: true, hemp: 100 })
  const { s, output, rig, sim, device, renderer } = state
  const copies = []
  const encode = device.createCommandEncoder
  device.createCommandEncoder = () => {
    const cmd = encode()
    cmd.copyTextureToTexture = (a, b, size) => {
      if (a.texture.label !== 'Fixed stone depth') return
      a.texture.use()
      b.texture.use()
      assert.deepEqual(size, [3072, 3072])
      assert.ok(a.texture.usage & GPUTextureUsage.COPY_SRC)
      assert.ok(b.texture.usage & GPUTextureUsage.COPY_DST)
      copies.push(a.texture)
    }
    return cmd
  }
  const other = renderer.partner(s)
  const draw = (time, target = renderer, patch = {}) => {
    device.log.draws.length = copies.length = 0
    sim.time = time
    target.render(output, rig, sim, { ...s, ...patch }, 0)
    return device.log.draws.filter(([vs]) => vs === 'shadowVS')
      .map(([, , count, , start = 0]) => [start, count])
      .sort((a, b) => a[0] - b[0])
  }
  try {
    const first = draw(0)
    assert.equal(copies.length, 0)
    const build = draw(0.1)
    assert.equal(copies.length, 1)
    const stone = copies[0]
    assert.ok(build.length > 1)
    let next = 0
    for (const [start, count] of build) {
      assert.equal(start, next)
      next += count
    }
    assert.deepEqual(first, [[0, next]])
    const moving = draw(0.2)
    assert.deepEqual(copies, [stone])
    assert.ok(moving.reduce((total, [, count]) => total + count, 0) < next)
    const plants = renderer.field.draws.filter((d) => d.plant && d.instances)
    assert.deepEqual(device.log.draws.filter(([vs]) => vs === 'scanSun').map((d) => d[4]), plants.map((d) => d.start))
    assert.deepEqual(draw(0.2), [])
    assert.equal(copies.length, 0)
    draw(0, other)
    assert.deepEqual(draw(0.1, other), first)
    assert.equal(copies.length, 0, 'no second full-size cache across partners')
    assert.deepEqual(draw(0.2, renderer, { sun: s.sun + 1 }), first)
    assert.ok(stone.disposed)
    draw(0.2, other)
    const second = copies[0]
    assert.ok(second && !second.disposed)
    draw(0.3, other, { shadows: false })
    assert.ok(second.disposed)
    draw(0.4)
    draw(0.5)
    const final = copies[0]
    assert.ok(final && !final.disposed)
    renderer.syncTerrain({ ...s, basin: s.basin + 1 }, sim)
    assert.ok(final.disposed)
  } finally {
    other.destroy()
    close(state)
  }
})

test('disabled reflections need one texel and never keep highlights from another frame', () => {
  const state = setup({ quality: 'Ultra', reflection: 0, liquid: 'Water', liquidMix: 0, model: 'Physical' })
  const { renderer, s, output, rig, sim } = state
  const draw = (patch) => {
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return renderer.images
  }
  try {
    const disabled = draw({})
    assert.equal(disabled.mirror.width, 1)
    assert.equal(disabled.mirrorZ.height, 1)
    const full = draw({ reflection: 100 })
    assert.equal(full.color, disabled.color)
    assert.ok(disabled.mirror.disposed && disabled.mirrorZ.disposed)
    assert.equal(full.mirror.width, 3840)
    assert.equal(full.mirrorZ.height, 2160)
    for (const liquid of ['Magma', 'Blood', 'Mud']) assert.equal(draw({ liquid }).mirror, full.mirror)
    const debug = draw({ model: 'Depth', reflection: 100 })
    assert.equal(debug.mirror.width, 1)
    assert.ok(full.mirror.disposed && full.mirrorZ.disposed)
    assert.equal(draw({ reflection: 100, quality: 'High' }).mirror.width, 1920)
    assert.equal(draw({ reflection: 100, quality: 'Low' }).mirror.width, 1280)
  } finally {
    close(state)
  }
})

test('half reflections shrink only the live Ultra image and follow resizes, device limits and photos', () => {
  const state = setup({ quality: 'Ultra', reflection: 100, liquid: 'Water', liquidMix: 0, model: 'Physical' })
  const { renderer, device, s, rig, sim } = state
  const partner = renderer.partner(s)
  const draw = (width, height, patch = {}, camera = rig, view = renderer) => {
    const frame = device.createTexture({ size: [width, height], format: 'rgba8unorm' })
    view.render(frame, camera, sim, { ...s, ...patch }, 0)
    frame.destroy()
    const { mirror, mirrorZ } = view.images
    assert.deepEqual([mirrorZ.width, mirrorZ.height], [mirror.width, mirror.height])
    return [mirror.width, mirror.height]
  }
  try {
    assert.deepEqual(draw(1920, 1080), [1920, 1080], 'full size unless the viewer asks')
    const full = renderer.images
    renderer.halfReflections = true
    assert.deepEqual(draw(1920, 1080), [960, 540])
    assert.ok(full.mirror.disposed && full.mirrorZ.disposed)
    assert.equal(renderer.images.color, full.color, 'the other targets stay')
    assert.deepEqual(draw(1920, 1080, {}, rig, partner), [960, 540], 'the arriving scene agrees')
    assert.deepEqual(draw(1281, 721), [641, 361])
    for (const quality of ['High', 'Low']) {
      const half = draw(1920, 1080, { quality })
      renderer.halfReflections = false
      assert.deepEqual(draw(1920, 1080, { quality }), half, quality)
      renderer.halfReflections = true
    }
    assert.deepEqual(draw(15360, 8640), [3840, 2160])
    assert.deepEqual(draw(1920, 1080, { reflection: 0 }), [1, 1])
    const plan = m.photoPlan(1920, 1080, { edge: 0, samples: 1, budget: 'Normal' })
    const photo = rig.exposure(plan, m.photoSample(plan, 0, 0))
    assert.deepEqual(draw(plan.passWidth, plan.passHeight, {}, photo), [plan.passWidth, plan.passHeight])
    assert.deepEqual(draw(plan.passWidth, plan.passHeight), [plan.passWidth, plan.passHeight].map((n) => Math.ceil(n / 2)))
    renderer.halfReflections = false
    assert.deepEqual(draw(1920, 1080), [1920, 1080])
  } finally {
    partner.destroy()
    close(state)
  }
})

test('video groups follow the input and return texture, while the shutter reads its own history', () => {
  const state = setup({ shutter: 0.3 })
  const { device, renderer, output, rig, sim, s } = state
  const memory = () => device.createTexture({ size: [32, 32], format: 'rgba16float' })
  const one = memory()
  const two = memory()
  try {
    renderer.render(output, rig, sim, s, 0)
    const { processor, shutter, rt } = renderer.bindings
    const texture = (group, binding) => group.entries.find(e => e.binding === binding).resource.texture
    const pool = processor(true, one)
    const opaque = processor(false, one)
    assert.equal(texture(pool, 0), rt.color)
    assert.equal(texture(opaque, 0), rt.opaque)
    assert.equal(texture(opaque, 4), one)
    assert.equal(texture(processor(false, two), 4), two)
    assert.equal(texture(processor(false), 4), rt.glow)
    assert.equal(processor(false, one), opaque)
    assert.equal(processor(true, one), pool)
    assert.ok(renderer.history)
    assert.equal(texture(shutter, 3), renderer.history)
    assert.equal(texture(shutter, 4), rt.glow)
    assert.equal(texture(renderer.bindings.finish, 4), renderer.history)
  } finally {
    one.destroy()
    two.destroy()
    close(state)
  }
})

test('sky and post reuse one group per view or level and leave four fragment texture slots free', () => {
  const state = setup({ maskBloom: 83, gradeFloor: 1, bloom: 55, shutter: 0.3, patternMix: 80,
    riverEnabled: true, dyeEnabled: true, dyePaper: 50 })
  const { renderer, s, output, rig, sim } = state
  try {
    renderer.render(output, rig, sim, s, 0)
    const { p, bindings, masks, dyeAtlas, patterns, grid } = renderer
    assert.ok(masks.matte && dyeAtlas && patterns)
    const slots = (pipeline) => pipeline.layout.bindGroupLayouts
      .flatMap((group) => group.entries)
      .filter((e) => e.texture && (e.visibility & GPUShaderStage.FRAGMENT)).length
    for (const pipeline of [p.output, p.display, p.extended, p.shutter, p.pool, p.drawingOutput(output.format)])
      assert.equal(slots(pipeline), 12)
    assert.equal(p.output.layout, p.display.layout)
    // Banks and scanned boulders share the geology map. Leaf edges only need globals.
    assert.equal(p.scanned.layout, p.rocks.layout)
    assert.equal(p.placedStone.layout, p.rocks.layout)
    assert.equal(p.leafEdges.layout.bindGroupLayouts[0], p.scanned.layout.bindGroupLayouts[0])
    assert.equal(slots(p.leafEdges), 8)
    assert.notEqual(p.pool.layout, p.output.layout)
    assert.equal(slots(p.probePool), 9)
    assert.equal(slots(p.rocks), 12)
    assert.equal(slots(p.poolWater(true, true)), 12)
    assert.equal(slots(p.highlights), 8)
    assert.equal(slots(p.horizontalGlow), 5)
    assert.equal(slots(p.bloom), 6)
    assert.equal(slots(p.captureSky), 4)
    assert.equal(slots(p.filterSky), 4)
    const ids = (group) => group.entries.map((e) => e.binding)
    assert.deepEqual(ids(renderer.assets.bankPass()), [0, 13, 14, 15, 16])
    assert.deepEqual(ids(bindings.post), [0, 1, 2, 3, 4, 9, 10])
    assert.equal(slots(p.sky), 9)
    assert.deepEqual(ids(bindings.sky.panorama), [8])
    assert.equal(bindings.sky.panorama.entries[0].resource, bindings.inputs.galaxy)
    for (const sky of [p.sky, p.captureSky, p.filterSky])
      assert.equal(sky.layout.bindGroupLayouts[1], p.panorama)
    for (const [level, { view, inputs: group }] of bindings.sky.levels.entries()) {
      assert.deepEqual(ids(group), [0, 1, 2, 7, 9])
      const previous = group.entries.at(-1).resource
      assert.notEqual(previous, view)
      assert.equal(previous, level ? bindings.sky.levels[level - 1].view : bindings.inputs.galaxy)
    }
    const first = bindings.forGrid(grid.current)
    assert.ok(first.globals.every(group => !ids(group).includes(8)))
    assert.deepEqual(ids(first.poolFrame), [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 12, 13, 15])
    assert.deepEqual(ids(first.probeInputs), [0, 2, 5])
    const water = first.water(renderer.assets.fallbackCube)
    assert.deepEqual(ids(water), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    assert.equal(first.water(renderer.assets.fallbackCube), water)
    sim.tick(s)
    renderer.render(output, rig, sim, s, 1)
    assert.equal(renderer.bindings, bindings)
    assert.notEqual(bindings.forGrid(grid.current), first)
  } finally {
    close(state)
  }
})

test('each camera pass resumes the same coverage until a mask or the image size changes', () => {
  const state = setup()
  const { renderer, rig, sim, device, output, s } = state
  const smaller = device.createTexture({ size: [128, 72], format: output.format })
  function draw(settings, target = output) {
    renderer.render(target, rig, sim, settings, 0)
    return renderer.bindings.attachments
  }
  try {
    const plain = draw(s)
    assert.equal(plain.camera.length, 1)
    assert.equal(draw(s), plain)
    const masked = { ...s, maskBloom: 83, gradeFloor: 1, bloom: 55 }
    const first = draw(masked)
    const { dry, wet, matte } = renderer.masks
    assert.ok(matte)
    for (const pass of [first.camera, first.resumeCamera, first.pool]) {
      assert.equal(pass.length, 4)
      assert.deepEqual(pass.slice(1).map(a => a.view.texture), [dry, wet, matte])
      assert.ok(pass.every(a => a.loadOp === (pass === first.camera ? 'clear' : 'load')))
    }
    assert.equal(first.mirror.length, 1)
    assert.equal(first.mirrorDepth.depthStoreOp, 'store')
    assert.equal(first.transientDepth.depthStoreOp, 'discard')
    assert.equal(first.readDepth.depthReadOnly, true)
    assert.equal(draw(masked), first)
    const resized = draw(masked, smaller)
    assert.notEqual(resized, first)
    assert.ok([dry, wet, matte].every(image => image.disposed))
    assert.equal(resized.pool[0].view.texture.width, smaller.width)
    assert.equal(draw(s, smaller).pool.length, 1)
  } finally {
    smaller.destroy()
    close(state)
  }
})

test('overlays reopen the pool only when a draw needs a different depth mode', () => {
  const state = setup({
    realPlume: 0, shadows: false, foliage: false, leafFall: 0, diveEnabled: false,
    spray: 0, jetSpray: 0,
  })
  const { device, renderer, rig, output, sim, s } = state
  const encoder = device.createCommandEncoder
  const layers = []
  device.createCommandEncoder = () => {
    const cmd = encoder()
    const begin = cmd.beginRenderPass
    cmd.beginRenderPass = (spec) => {
      const pass = begin(spec)
      const depth = spec.depthStencilAttachment
      if (depth && spec.colorAttachments[0]?.view.texture === renderer.images.color) {
        const layer = [depth.depthReadOnly ? 'sample' : 'write']
        layers.push(layer)
        const set = pass.setPipeline
        pass.setPipeline = (pipeline) => {
          layer.push(pipeline.fragment.entryPoint)
          set(pipeline)
        }
      }
      return pass
    }
    return cmd
  }
  function draw(patch) {
    layers.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return layers
  }
  try {
    assert.deepEqual(draw({ orbCount: 1 }), [['write', 'sphereFS']])
    assert.deepEqual(draw({ temperature: 140 }), [['write', 'bubbleFS', 'plumeFS']])
    assert.deepEqual(draw({ orbCount: 1, temperature: 140 }), [['write', 'sphereFS', 'bubbleFS', 'plumeFS']])
    assert.deepEqual(draw({ weather: 'Rain', rain: 20 }), [['sample', 'weatherFS']])
    const spray = draw({ orbCount: 1, spray: 80, temperature: 140 })
    assert.deepEqual(spray.map(([mode]) => mode), ['write', 'sample', 'write'])
    assert.ok(spray[1].length > 1)
  } finally {
    close(state)
  }
})

test('preparing a masked scene queues the selected effects once and leaves no synchronous draw compile', async () => {
  const state = setup({ weather: 'Rain', rain: 30, toasters: 2, toastSlices: 3, orbCount: 4, shutter: 0.2,
    maskBloom: 75, gradeFloor: 1, bloom: 42, freeze: 10, shardCount: 2, shardGlow: 0.5 })
  const { renderer, s, device, output, rig, sim } = state
  const async = [], sync = []
  const compile = device.createRenderPipeline
  device.createRenderPipeline = (spec) => {
    sync.push(spec.label)
    return compile(spec)
  }
  device.createRenderPipelineAsync = async (spec) => {
    async.push(spec.label)
    return compile(spec)
  }
  try {
    renderer.prefetch(s, false)
    assert.deepEqual(async, [], 'an immediate cut cannot await a hint')
    renderer.prefetch(s)
    renderer.warm(s, true)
    renderer.prefetch(s)
    await new Promise((done) => setImmediate(done))
    assert.deepEqual(sync, [])
    assert.equal(device.log.draws.length, 0)
    for (const fn of ['sphereFS', 'recordFace', 'filterFace', 'probePoolFS', 'weatherFS', 'shardFS', 'iceFS', 'shutterFS', 'rockFS · zones and mask',
      'poolFS · zones and mask', 'sphereFS · zones and mask', 'weatherFS · zones and mask'])
      assert.equal(async.filter((v) => v === fn).length, 1, fn)
    assert.ok(!async.includes('forgeSparkFS'))
    const count = async.length
    renderer.warm(s, true)
    renderer.render(output, rig, sim, s, 0)
    assert.equal(async.length, count)
    assert.deepEqual(sync, [])
  } finally {
    close(state)
  }
})

test('a live edit gives the GPU queue a turn between new pipeline requests', async () => {
  const device = deviceForAudit()
  const begun = []
  const create = device.createRenderPipelineAsync
  device.createRenderPipelineAsync = spec => {
    begun.push(spec.fragment.entryPoint)
    return create(spec)
  }
  const { library } = m.pipelinePlan(device, 'bgra8unorm')
  let resume
  const pause = new Promise(resolve => { resume = resolve })
  let notify
  const waiting = new Promise(resolve => { notify = resolve })
  device.queue.onSubmittedWorkDone = () => {
    notify()
    return pause
  }
  const both = library.readyForEdit(() => {
    library.warm('motes')
    library.warm('bubble')
  })
  try {
    await Promise.race([waiting, both])
    assert.deepEqual(begun, ['moteFS'])
  } finally {
    resume()
    await both
  }
  assert.deepEqual(begun, ['moteFS', 'bubbleFS'])
})

test('a synchronous pipeline error releases the pending hint and a later request can retry', async () => {
  const state = setup()
  const { device, renderer: { p } } = state
  try {
    let attempts = 0
    const compile = device.createRenderPipeline
    device.createRenderPipelineAsync = spec => {
      if (++attempts === 1) throw Error('no descriptor accepted')
      return Promise.resolve(compile(spec))
    }
    assert.equal(await p.gather(() => p.warm('motes')), true)
    assert.equal(await p.gather(() => p.warm('motes')), false)
    assert.equal(attempts, 2)
    assert.equal(p.motes.fragment.entryPoint, 'moteFS')
    await p.settled()
    assert.equal(p.compiling, false)
  } finally {
    close(state)
  }
})

test('a rejected hint cannot mark a successful immediate cut as broken', async () => {
  const state = setup()
  const { device, renderer: { p } } = state
  try {
    let fail
    device.createRenderPipelineAsync = () => new Promise((_, reject) => { fail = reject })
    const hint = p.gather(() => p.warm('motes'))
    const cut = p.motes
    fail(Error('late rejection'))
    assert.equal(await hint, false)
    assert.equal(p.motes, cut)
    assert.equal(p.gather(() => p.warm('motes')), undefined)
  } finally {
    close(state)
  }
})

test('a cut before compilation and a rejected background hint both keep immediate drawing available', async () => {
  const state = setup()
  const { device, renderer: { p } } = state
  try {
    const compile = device.createRenderPipeline
    let resolved
    device.createRenderPipelineAsync = async (spec) => (resolved = compile(spec))
    p.warm('motes')
    const cut = p.motes
    assert.notEqual(cut, resolved)
    await Promise.resolve()
    assert.equal(p.motes, cut)
    p.warmCoverage(cut, true)
    const masked = p.shaped(cut)
    assert.notEqual(masked, resolved)
    await Promise.resolve()
    assert.equal(p.shaped(cut), masked)
    device.createRenderPipelineAsync = async () => { throw Error('deliberate rejection') }
    p.warm('ice', false)
    p.warmCoverage(p.pool, false)
    await new Promise((done) => setImmediate(done))
    assert.equal(p.ice.fragment.entryPoint, 'iceFS')
    assert.equal(p.masked(p.pool).fragment.targets.length, 3)
  } finally {
    close(state)
  }
})

test('growing branches and wind remain in the live shadow pass when stone is cached', () => {
  const state = setup({ quality: 'High', shadows: true, sway: 1, foliage: true, hemp: 100,
    branchCover: 1, branchRoots: 0.24, branchForks: 0.78, branchThirst: 0.67, vineRock: 1, vineWall: 1,
    vineReach: 1, vineDensity: 0, vineDrop: 0, growSeconds: 5, growCycle: 1 })
  const { renderer, s, sim, rig, output, device } = state
  try {
    const { spans } = m.landscapes.read(s).terrain.vines
    const draw = (time, cover = 1) => {
      sim.time = time
      device.log.draws.length = 0
      renderer.render(output, rig, sim, { ...s, branchCover: cover }, 0)
      return device.log.draws.filter(([vs]) => vs === 'vineSun').reduce((sum, call) => sum + call[3], 0)
    }
    draw(0)
    draw(0.1)
    const cached = renderer.shadows.fixed
    const pieces = (shown) => ['wood', 'leaf', 'fill', 'bloom'].reduce((sum, key) =>
      sum + shown.reduce((n, on, i) => on ? n + spans[key][i + 1] - spans[key][i] : n, 0), 0)
    const seen = new Set()
    for (const [time, cover] of [[1.4, 1], [2.3, 0.35], [3.4, 1], [4.2, 0.5]]) {
      const count = draw(time, cover)
      const shown = Array.from({ length: spans.wood.length - 1 }, (_, i) => renderer.objects.branches.frame[2 * i] > 0)
      assert.equal(count, pieces(shown))
      assert.equal(renderer.shadows.fixed, cached)
      seen.add(count)
    }
    assert.ok(seen.size > 1 && Math.max(...seen) > 0)
  } finally {
    close(state)
  }
})

test('opening uses worker data immediately, a different key or a failed worker takes the normal CPU path', async () => {
  const previous = globalThis.Worker
  const s = m.preset(0)
  const other = { ...s, terrainSeed: s.terrainSeed + 1 }
  const cache = new m.LandscapeCache()
  const data = m.landscapes.read(s)
  try {
    globalThis.Worker = class {}
    const calls = []
    cache.worker.build = async (settings, small) => {
      calls.push([settings, small])
      return settings === s ? data : undefined
    }
    await cache.opening(s)
    await cache.opening(s)
    assert.equal(cache.read(s), data)
    await cache.opening(other)
    assert.deepEqual(calls, [[s, false], [other, false]])
    assert.equal(cache.has(other), false)
    const fallback = cache.read(other)
    assert.notEqual(fallback.terrain, data.terrain)
    assert.equal(cache.read(other), fallback)
  } finally {
    cache.dispose()
    if (previous === undefined) delete globalThis.Worker
    else globalThis.Worker = previous
  }
})

test('a landscape job that never answers ends one worker and the next job reaches another', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const previous = Object.getOwnPropertyDescriptors(globalThis)
  const s = m.preset(0)
  const { vertices, architecture, solidCount, withoutHemp, hemp, field, terrain } = m.landscapes.read(s)
  const { heights, face, branches } = terrain
  const workers = []
  let answers = false
  class Worker {
    constructor() { workers.push(this) }
    postMessage({ id }) {
      if (id === undefined || !answers) return
      queueMicrotask(() => this.onmessage({
        data: { id, vertices, architecture, solidCount, withoutHemp, hemp, field, heights, face, branches },
      }))
    }
    terminate() { this.ended = true }
  }
  const document = {
    getElementById: () => null,
    querySelector: (name) => name.includes('terrain-worker') ? { content: 'terrain.js' } : null,
  }
  for (const [name, value] of Object.entries({ Worker, document }))
    Object.defineProperty(globalThis, name, { value, configurable: true })
  const cache = new m.LandscapeCache()
  try {
    const lost = cache.opening(s)
    // A slow computer may need more than three seconds.
    t.mock.timers.tick(9_999)
    assert.equal(workers[0].ended, undefined)
    t.mock.timers.tick(1)
    await lost
    assert.ok(workers[0].ended)
    assert.equal(cache.has(s), false)
    answers = true
    await cache.opening(s)
    assert.equal(workers.length, 2)
    assert.ok(cache.has(s))
  } finally {
    cache.dispose()
    for (const name of ['Worker', 'document'])
      if (previous[name]) Object.defineProperty(globalThis, name, previous[name])
      else delete globalThis[name]
  }
})

test('starting shader creation ahead of terrain holds no textures or meshes and compiles the shared set once', () => {
  const device = deviceForAudit()
  const create = device.createRenderPipeline
  let built = 0
  device.createRenderPipeline = (spec) => {
    built++
    return create(spec)
  }
  const begin = m.Renderer.begin(device, 'bgra8unorm')
  assert.equal(device.log.live, 0)
  const shared = built
  assert.ok(shared > 0)
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const renderer = begin(maps, m.preset(0))
  try {
    assert.equal(built, shared)
    assert.ok(device.log.live > 1)
  } finally {
    renderer.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('listing named passes needs no shader and reading a warmed pass never recompiles it', async () => {
  const device = deviceForAudit()
  const built = []
  const create = device.createRenderPipeline
  device.createRenderPipeline = spec => {
    built.push(spec)
    return create(spec)
  }
  device.createRenderPipelineAsync = async spec => device.createRenderPipeline(spec)
  const plan = m.pipelinePlan(device, 'bgra8unorm')
  const { library } = plan
  const keys = Object.keys(library)
  assert.ok(keys.includes('displayHDR') && keys.includes('groveShadow'))
  assert.equal(built.length, 0)
  await library.ready(() => library.warm('displayHDR'))
  assert.equal(built.length, 1)
  assert.equal(library.displayHDR, library.displayHDR)
  assert.equal(built.length, 1)
  const grove = library.groveShadow
  assert.equal(grove, library.groveShadow)
  assert.equal(built.length, 2)
  assert.equal(plan.now().groveShadow, grove)
})

test('parallel opening awaits every pass before exposing a reusable renderer and keeps optional effects cold', async () => {
  const device = deviceForAudit()
  const create = device.createRenderPipeline
  const pending = []
  const built = []
  device.createRenderPipeline = (spec) => {
    built.push(spec.label)
    return create(spec)
  }
  device.createRenderPipelineAsync = (spec) => new Promise((resolve) => {
    pending.push(() => resolve(create(spec)))
  })
  const sky = []
  device.createShaderModule = (spec) => {
    if (spec.code.includes('fn skyRadiance(')) sky.push(spec.label)
    return spec
  }
  let ready = false
  const opening = m.Renderer.prepare(device, 'bgra8unorm').then((create) => {
    ready = true
    return create
  })
  assert.equal(pending.length, 10)
  assert.deepEqual([...new Set(sky)], ['Landscape'])
  const last = pending.shift()
  for (const complete of pending.reverse()) complete()
  await new Promise((done) => setImmediate(done))
  assert.equal(ready, false)
  last()
  const begin = await opening
  assert.equal(device.log.live, 0)
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const renderer = begin(maps, m.preset(0))
  try {
    const { p } = renderer
    assert.deepEqual(built, [])
    assert.equal(p.pool.fragment.entryPoint, 'poolFS')
    assert.equal(p.output.fragment.targets[0].format, 'bgra8unorm')
    assert.equal(p.masked(p.pool).fragment.targets.length, 3)
    assert.equal(p.shaped(p.curtain).fragment.targets.length, 4)
    assert.equal(p.glass, p.glass)
    assert.deepEqual(built, ['poolFS · zones', 'fallsFS · zones and mask', 'lensFS'])
  } finally {
    renderer.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('a transition moves the larger attachments once and keeps each scene’s own lights and waves', () => {
  const state = setup({ quality: 'High', reflection: 1, shadows: true, bloom: 1 })
  const { renderer, device, output, rig, sim, s } = state
  const tiny = device.createTexture({ size: [256, 144], format: output.format })
  const incoming = renderer.partner(s)
  try {
    renderer.render(output, rig, sim, s, 0)
    incoming.render(tiny, rig, sim, s, 0)
    const full = renderer.images
    const small = incoming.images
    const grid = incoming.grid
    const shadow = incoming.shadow
    renderer.takeTargets(incoming)
    assert.equal(incoming.images, small, 'a smaller partner keeps its own set')
    incoming.takeTargets(renderer)
    assert.equal(incoming.images, full)
    assert.equal(renderer.images, undefined)
    assert.equal(renderer.width, 0)
    assert.equal(incoming.width, output.width)
    assert.ok(Object.values(small).every(image => image.disposed))
    assert.equal(incoming.bindings, undefined)
    assert.equal(renderer.bindings, undefined)
    renderer.destroy()
    incoming.render(output, rig, sim, s, 0)
    assert.equal(incoming.grid, grid)
    assert.equal(incoming.shadow, shadow)
    assert.equal(incoming.images.color, full.color)
    assert.ok(Object.values(full).every(image => !image.disposed))
    incoming.releaseTargets()
    assert.ok(Object.values(full).every(image => image.disposed))
    incoming.releaseTargets()
  } finally {
    tiny.destroy()
    incoming.destroy()
    close(state)
  }
})

test('a desktop opening draws its first frame without building a pipeline in it', async () => {
  const late = []
  for (let i = 0; i < m.presets.length; i += 41) {
    const device = deviceForAudit()
    const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
    const output = device.createTexture({ size: [960, 540], format: 'bgra8unorm' })
    const s = m.preset(i)
    const renderer = await m.Renderer.overlap(device, 'bgra8unorm')(maps, s)
    const create = device.createRenderPipeline
    device.createRenderPipeline = (spec) => {
      late.push([spec.label, m.presets[i].name])
      return create(spec)
    }
    const sim = new m.Simulation()
    const rig = new m.CameraRig()
    rig.frame(s)
    sim.terrain = renderer.terrain
    rig.update(16 / 9, s.fov, 0, s, sim.terrain, sim)
    renderer.render(output, rig, sim, s, 0)
    renderer.destroy()
  }
  assert.deepEqual(late, [])
})

test('a plain visit compiles exactly what the first scene uses, before the app arrives', async () => {
  const compiled = async (effects) => {
    const drawn = new Set(), built = []
    const device = deviceForAudit((pipeline) => drawn.add(pipeline))
    const create = device.createRenderPipelineAsync
    device.createRenderPipelineAsync = async (spec) => {
      const pipeline = await create(spec)
      built.push(pipeline)
      return pipeline
    }
    const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
    const output = device.createTexture({ size: [960, 540], format: 'bgra8unorm' })
    const s = m.preset(0), rig = new m.CameraRig(), sim = new m.Simulation()
    const plan = m.startPlan(device, output.format, effects)
    const renderer = await m.Renderer.overlap(device, output.format, plan)(maps, s)
    try {
      rig.frame(s)
      sim.terrain = renderer.terrain
      rig.update(16 / 9, s.fov, 0, s, sim.terrain, sim)
      renderer.render(output, rig, sim, s, 0)
      assert.deepEqual(built.filter((p) => !drawn.has(p)).map((p) => p.label), [], 'unused opening passes')
      assert.equal(built.length, drawn.size)
      return built.map((p) => p.label).sort()
    } finally {
      close({ renderer, maps, output, device })
    }
  }
  assert.deepEqual(await compiled(m.openingEffects), await compiled([]))
})

test('late startup and the eager page use the same programs for a plain visit', async () => {
  const programs = async (eager) => {
    const device = deviceForAudit()
    const shaders = new Map(), create = device.createRenderPipelineAsync
    device.createRenderPipelineAsync = (spec) => {
      const key = [spec.label, spec.depthStencil?.depthWriteEnabled, JSON.stringify(spec.fragment?.constants)].join()
      shaders.set(key, spec.vertex.module.code)
      return create(spec)
    }
    const s = m.preset(0), maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
    const plan = eager ? m.startPlan(device, 'bgra8unorm', m.openingEffects) : undefined
    const renderer = await m.Renderer.overlap(device, 'bgra8unorm', plan, s)(maps, s)
    renderer.destroy()
    maps.destroy()
    return shaders
  }
  const first = await programs(true), late = await programs(false)
  assert.ok(first.size >= 10)
  assert.equal(first.size, late.size)
  for (const [key, code] of first) assert.ok(code === late.get(key), key)
})

test('a plain visit can switch materials, lights and sky and return without compiling during a draw', async () => {
  const device = deviceForAudit()
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const output = device.createTexture({ size: [960, 540], format: 'bgra8unorm' })
  const initial = m.preset(0), rig = new m.CameraRig(), sim = new m.Simulation()
  const plan = m.startPlan(device, output.format, m.openingEffects)
  const renderer = await m.Renderer.overlap(device, output.format, plan)(maps, initial)
  const used = new Map(), late = []
  const compile = device.createRenderPipeline, encoder = device.createCommandEncoder
  device.createRenderPipeline = (spec) => {
    late.push(spec.label)
    return compile(spec)
  }
  device.createCommandEncoder = () => {
    const cmd = encoder(), begin = cmd.beginRenderPass
    cmd.beginRenderPass = (spec) => {
      const pass = begin(spec), set = pass.setPipeline
      pass.setPipeline = (pipeline) => {
        if (pipeline.fragment) used.set(pipeline.fragment.entryPoint, pipeline)
        set(pipeline)
      }
      return pass
    }
    return cmd
  }
  rig.frame(initial)
  sim.terrain = renderer.terrain
  const draw = async (patch, full) => {
    const s = { ...initial, ...patch }
    await renderer.compileScene(s)
    rig.update(16 / 9, s.fov, 0, s, sim.terrain, sim)
    used.clear()
    renderer.render(output, rig, sim, s, 0)
    const name = JSON.stringify(patch)
    for (const key of ['poolFS', 'fallsFS', 'particleFS', 'rockFS', 'atmosphere']) {
      assert.ok(used.has(key), `${key} absent ${name}`)
      assert.equal(used.get(key).label.includes('complete'), full.includes(key), `${key} ${name}`)
    }
    assert.deepEqual(late, [], name)
  }
  try {
    const water = ['poolFS', 'fallsFS', 'particleFS']
    await draw({}, [])
    const opening = new Map(used)
    const code = name => used.get(name).fragment.module.code
    assert.doesNotMatch(code('weatherFS'), /fn stormSeed\(/)
    assert.doesNotMatch(code('finish'), /if\(g\.julia\.x>0\./)
    await draw({ weather: 'Rain', rain: 35 }, [])
    assert.match(code('weatherFS'), /fn stormSeed\(/)
    await draw({ weather: 'Snow', rain: 0, julia: 1 }, [])
    assert.equal(used.get('weatherFS'), opening.get('weatherFS'))
    assert.match(code('finish'), /if\(g\.julia\.x>0\./)
    await draw({}, [])
    assert.equal(used.get('finish'), opening.get('finish'))
    const glass = { realLight: 0, realFootLine: 0 }
    await draw(glass, [])
    // The active sheet stays until the replacement is ready.
    await renderer.looks.pending
    await draw(glass, [])
    // At zero strength the shared sheet draws glass without a second program.
    assert.equal(used.get('fallsFS'), opening.get('fallsFS'))
    assert.equal(used.get('particleFS'), opening.get('particleFS'))
    await draw({}, [])
    await renderer.looks.pending
    await draw({ moon: 6 }, ['atmosphere'])
    await draw({ jetSpray: 40 }, ['particleFS'])
    await draw({ pondScum: 30 }, ['poolFS'])
    await draw({ mixDoseC: 12 }, water)
    await draw({ liquidMix: 35 }, water)
    await draw({ sunBPower: 1, gradeFloor: 1, maskBloom: 75 }, [...water, 'rockFS'])
    assert.equal(used.get('poolFS').fragment.targets.length, 4)
    await draw({}, [])
    for (const key of ['poolFS', 'fallsFS', 'particleFS', 'rockFS', 'atmosphere'])
      assert.equal(used.get(key), opening.get(key), key)
  } finally {
    close({ renderer, maps, output, device })
  }
})

test('a flooded slide can reveal the selected free fall without compiling inside a frame', async () => {
  for (const patch of [{}, { realLight: 0, realFootLine: 0 }, { stainTannin: .5 }]) {
    const device = deviceForAudit(), late = []
    const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
    const output = device.createTexture({ size: [960, 540], format: 'bgra8unorm' })
    const s = { ...m.preset(0), ...patch, slideRun: 3.2, floodEnabled: true }
    const renderer = await m.Renderer.overlap(device, output.format, undefined, s)(maps, s)
    const create = device.createRenderPipeline
    device.createRenderPipeline = (spec) => {
      late.push(spec.label)
      return create(spec)
    }
    try {
      const rig = new m.CameraRig(), sim = new m.Simulation()
      rig.frame(s)
      sim.terrain = renderer.terrain
      rig.update(16 / 9, s.fov, 0, s, sim.terrain, sim)
      renderer.render(output, rig, sim, s, 0)
      assert.ok(device.log.draws.some(([, fs]) => fs === 'slideFS'))
      device.log.draws.length = 0
      renderer.render(output, rig, sim, { ...s, slideRun: 0, floodEnabled: false }, 0)
      assert.ok(device.log.draws.some(([, fs]) => fs === 'fallsFS'))
      assert.deepEqual(late, [], JSON.stringify(patch))
    } finally {
      close({ renderer, maps, output, device })
    }
  }
})

test('mobile and immediate startup prepare only the selected sheet of water', async () => {
  for (const mode of ['serial', 'parallel', 'immediate', 'fallback']) {
    for (const [patch, expected] of [
      [{}, { surges: 0, surgeKinds: 0 }],
      [{ look: 'N64' }, { realFalls: 0, surgeKinds: 0 }],
      [{ realSurges: 1, realHeight: 60, surgeKind: 'Rolls' }, {}],
      [{ stainTannin: .5 }, null],
      [{ boilAway: .5 }, null],
      [{ slideRun: 3.2 }, { surges: 0, surgeKinds: 0 }],
    ]) {
      const device = deviceForAudit(), sheets = []
      if (mode === 'fallback') device.createRenderPipelineAsync = undefined
      const key = mode === 'immediate' || mode === 'fallback' ? 'createRenderPipeline' : 'createRenderPipelineAsync'
      const create = device[key]
      device[key] = (spec) => {
        if (spec.fragment?.entryPoint === 'fallsFS') sheets.push(spec.fragment.constants)
        return create(spec)
      }
      const s = { ...m.preset(0), ...patch }
      if (mode === 'immediate') m.Renderer.begin(device, 'bgra8unorm', s)
      else await m.Renderer.prepare(device, 'bgra8unorm', mode === 'serial', s)
      assert.deepEqual(sheets, expected ? [expected] : [], `${mode} ${JSON.stringify(patch)}`)
    }
  }
})

test('opening retries only rejected passes and supports devices without asynchronous compilation', async () => {
  for (const available of [true, false]) {
    const device = deviceForAudit()
    const create = device.createRenderPipeline
    const built = []
    device.createRenderPipeline = (spec) => {
      built.push(spec.label)
      return create(spec)
    }
    device.createRenderPipelineAsync = available ? async (spec) => {
      if (spec.label === 'poolFS') throw Error('deliberate rejection')
      return create(spec)
    } : undefined
    const begin = await m.Renderer.prepare(device, 'rgba8unorm')
    if (available) assert.deepEqual(built, ['poolFS'])
    else assert.equal(built.length, 10)
    assert.equal(typeof begin, 'function')
    assert.equal(device.log.live, 0)
  }
})

test('a shadow cap skips both caster pipelines until the first enabled view', () => {
  const state = setup({ quality: 'Low', shadows: false })
  const { renderer, s, device, output, rig, sim } = state
  const build = device.createRenderPipeline
  const casters = []
  device.createRenderPipeline = (spec) => {
    const name = spec.vertex.entryPoint
    if (name === 'scanSun' || name === 'shadowVS') casters.push(name)
    return build(spec)
  }
  try {
    const draw = (shadows) => renderer.render(output, rig, sim, { ...s, shadows }, 0)
    draw(false)
    assert.equal(renderer.bindings.scan, undefined)
    assert.equal(renderer.shadows.sunGroup, undefined)
    assert.deepEqual(casters, [])
    draw(true)
    draw(false)
    draw(true)
    assert.deepEqual(casters.sort(), ['scanSun', 'shadowVS'])
  } finally {
    close(state)
  }
})

test('a frozen Photo reuses world-space light across eight rays and still shades every projection', () => {
  const state = setup({ quality: 'Ultra', rayPrism: 1, rayFocus: 2, backdrop: 'Landscape', reflection: 100 })
  const { renderer, s, device, rig, sim } = state
  const plan = m.photoPlan(768, 432, { edge: 0, samples: 2, budget: 'Small' }, {
    maxTextureDimension2D: 384, maxBufferSize: 384 * 216 * 16, maxStorageBufferBindingSize: 384 * 216 * 16,
  })
  assert.equal(plan.exposures, 8)
  const image = device.createTexture({ size: [384, 216], format: 'rgba16float' })
  const draw = (batch, i = 0) => {
    const offset = { ...m.photoSample(plan, Math.floor(i / 2), i % 2), batch }
    device.log.dispatches.length = device.log.draws.length = 0
    renderer.render(image, rig.exposure(plan, offset), sim, s, 0, undefined, 'rgba8unorm')
    const calls = device.log.draws
    const beams = calls.filter(([vs]) => vs === 'rayVS')
    assert.equal(device.log.dispatches.filter(([name]) => name === 'prepareRays').length, beams.length)
    const sky = calls.filter(([, fs]) => fs === 'captureSky' || fs === 'filterSky')
    assert.equal(calls.filter(([vs]) => vs === 'poolVS').length, 1)
    assert.ok(calls.some(([, fs]) => fs === 'finish'))
    if (beams.length) assert.deepEqual(beams[0].slice(2), [512 * 512 * 6, 3])
    return [sky.length, beams.length]
  }
  try {
    const batch = Symbol()
    assert.deepEqual(draw(batch), [6, 1])
    for (let i = 1; i < plan.exposures; i++) assert.deepEqual(draw(batch, i), [0, 0])
    sim.time += 0.1
    assert.deepEqual(draw(batch), [6, 1])
    assert.deepEqual(draw(Symbol()), [6, 1])
    assert.deepEqual(draw(), [6, 1])
    assert.deepEqual(draw(), [6, 1])
  } finally {
    image.destroy()
    close(state)
  }
})

test('small Low views trace pool reflections on screen and skip only the redundant scene pass', () => {
  const state = setup({ ...m.preset(0), quality: 'Low', model: 'Physical', reflection: 100,
    trace: false, shadows: false, space: 'Gorge', liquid: 'Water', liquidMix: 0 })
  const { renderer, device, rig, sim, s } = state
  const draw = (width, patch = {}, height = Math.floor(width * 9 / 16), camera = rig) => {
    const frame = device.createTexture({ size: [width, height], format: state.output.format })
    device.log.uniforms.length = device.log.draws.length = 0
    renderer.render(frame, camera, sim, { ...s, ...patch }, 0)
    const cameras = device.log.uniforms.filter((u) => u.length === globalsLength)
    const mode = readGlobal(cameras[0], 'sampling')[3]
    const work = device.log.draws
      .filter(([, fs]) => fs === 'rockFS' || fs === 'scanFS')
      .reduce((n, [, , count, instances = 1]) => n + count * instances, 0)
    frame.destroy()
    return { cameras: cameras.length, mode, work, mirror: renderer.images.mirror.width }
  }
  try {
    for (const width of [429, 640, 960, 961, 1100]) {
      const low = draw(width)
      const off = draw(width, { reflection: 0 })
      const accurate = draw(width, { trace: true })
      assert.equal(low.mode, -1)
      assert.equal(low.mirror, 1)
      assert.equal(off.mode, 0)
      assert.equal(low.work, off.work)
      assert.equal(low.cameras, 1)
      assert.equal(accurate.cameras, 2)
      const forms = draw(width, { orbCount: 2, orbRibbons: 1, orbLocal: 0 })
      assert.equal(forms.mode, -2)
      assert.equal(forms.cameras, 2)
      assert.equal(forms.work, low.work)
      assert.ok(forms.mirror > 1)
      assert.equal(device.log.draws.filter(([vs]) => vs === 'sphereVS').length, 4)
      assert.ok(low.work > 0 && low.work < accurate.work)
    }
    for (const patch of [
      { quality: 'High' }, { quality: 'Ultra' }, { liquid: 'Liquid metal' },
      { liquidB: 'Liquid metal', liquidMix: 50 }, { space: 'Saddle' }, { boilAway: 1 },
    ]) {
      const result = draw(1100, patch)
      assert.equal(result.mode, 0, JSON.stringify(patch))
      assert.equal(result.cameras, 2)
      assert.ok(result.mirror > 1)
    }
    assert.equal(draw(1101).cameras, 2)
    assert.equal(draw(619, {}, 1100).mode, -1)
    assert.equal(draw(619, {}, 1101).cameras, 2)
    const plan = m.photoPlan(1100, 619, { edge: 0, samples: 1, budget: 'Normal' })
    const photo = rig.exposure(plan, m.photoSample(plan, 0, 0))
    assert.equal(draw(1100, {}, 619, photo).cameras, 2)
    assert.equal(draw(1100).mode, -1)
  } finally {
    close(state)
  }
})

test('a rock slope throws its shadow once it is there, also where nothing else moves', async () => {
  const { s, device, output, rig, sim, renderer } = setup({ foliage: false })
  renderer.warm(s, false)
  await renderer.p.settled()
  const live = m.validateSettings({ ...s, slideRun: 3.2, slideSteps: 3 })
  let drawn = false, shaded = false
  const frame = (at) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, at, 0)
    const rock = m.slides(at) ? renderer.slide?.mesh.indices.length : undefined
    drawn = device.log.draws.some(([vs]) => vs === 'slideStoneVS')
    // The map of the sun has no fragment shader. It keeps what it holds until it is drawn again.
    if (device.log.draws.some(([, fs]) => fs === undefined)) shaded = device.log.draws.some(([, fs, count]) => fs === undefined && count === rock)
  }
  frame(s)
  frame(s)
  frame(live)
  assert.equal(drawn, false, 'its shaders are still being compiled')
  for (let i = 0; i < 20 && !drawn; i++) {
    await renderer.looks.pending
    frame(live)
  }
  assert(drawn)
  assert(shaded, 'the rock is in the map of the sun')
})

test('Firefox keeps new terrain passes behind the same fence as a pending blend', async t => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'Firefox/162.0' } })
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'navigator', saved)
    else delete globalThis.navigator
  })
  const device = deviceForAudit()
  const begun = []
  const create = device.createRenderPipelineAsync
  device.createRenderPipelineAsync = spec => {
    begun.push(spec.fragment.entryPoint)
    return create(spec)
  }
  const { library } = m.pipelinePlan(device, 'bgra8unorm')
  const fence = Promise.withResolvers()
  device.queue.onSubmittedWorkDone = () => fence.promise
  const blend = library.gather(() => library.warm('motes'), true)
  await Promise.resolve()
  const land = library.land('new bank', () => library.warm('bubble'))
  try {
    await new Promise(setImmediate)
    assert.deepEqual(begun, ['moteFS'])
  } finally {
    fence.resolve()
    await Promise.all([blend, land])
  }
  assert.deepEqual(begun, ['moteFS', 'bubbleFS'])
})
