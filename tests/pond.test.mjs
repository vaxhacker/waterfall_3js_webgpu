import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/pond'
      export { lockGroups } from './packages/waterfall-core/src/sim/random'
      export { settingTags } from './packages/waterfall-core/src/sim/scene-search'
      export * from './packages/waterfall-core/src/ui/pond'
      export * from './packages/waterfall-core/src/gpu/pond'
      export * from './packages/waterfall-core/src/gpu/frog'`,
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const {
  pond, pondControls, pondRecipes, pondActive, lockGroups, settingTags, frog, padGrid, blossomGrid, PondLayout,
} = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const { defaults } = m
const life = { ...defaults, lilyPads: 36, lilyBlooms: 5, pondScum: 25, duckweed: 52, frogs: 3, frogHops: 4 }

test('Pond life starts empty, and its controls, recipes, routes and scene files agree', () => {
  assert.equal(pondActive(defaults), false)
  const keys = Object.keys(pond.defaults)
  const old = { ...defaults }
  const bank = pondControls(defaults)
  assert.deepEqual([...bank.fields, ...bank.groups.flatMap(g => g.fields)].sort(), [...keys].sort())
  for (const key of keys) {
    delete old[key]
    const [name, low, high, step] = m.controls[key]
    assert.ok(name && step > 0 && pond.advice[key].length > 16)
    assert.equal(defaults[key], pond.defaults[key])
    assert.ok(defaults[key] >= low && defaults[key] <= high)
    assert.ok(m.assignable(key))
    assert.ok(lockGroups.Wildlife.includes(key), key)
    assert.throws(() => m.validateSettings({ ...defaults, [key]: high + step }))
  }
  assert.deepEqual(m.validateSettings(old), defaults)
  for (const { name, patch } of pondRecipes) {
    const s = m.validateSettings({ ...life, ...bank.base, ...patch, routes: { lilyOpen: 1, frogBreath: 16 } })
    assert.equal(pondActive(s), name !== 'Clear pond', name)
    const file = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
    assert.deepEqual(m.restoreScene(file, new m.CameraRig(), new m.Simulation()).settings, s)
  }
  assert.match(pondControls({ ...life, hardFloor: true }).help, /Hard floor/)
})

test('Search finds active pond settings using natural and compact spellings', () => {
  const tags = settingTags(life)
  const dry = settingTags({ ...life, hardFloor: true })
  const quiet = settingTags(defaults)
  for (const tag of ['lily pads', 'lilypads', 'water lilies', 'pond scum', 'pondscum', 'duckweed', 'frogs']) {
    assert.ok(tags.includes(tag), tag)
    assert.ok(!dry.includes(tag) && !quiet.includes(tag), tag)
  }
})

test('Sites stay in open water and do not move as populations change', () => {
  const layout = new PondLayout()
  const terrain = {
    spacing: 0.094,
    at: (x, z) => Math.hypot(x - life.pondX, z - life.pondZ) < 0.8 ? 1 : -1,
  }
  const get = (patch) => layout.uniforms({ ...life, ...patch }, terrain, 0).slice(24, -24)
  const full = get({ lilyPads: 48, lilyBlooms: 10, frogs: 6 })
  const few = get({ lilyPads: 2, lilyBlooms: 0, frogs: 1 })
  assert.deepEqual(few, full)
  assert.notDeepEqual(full, get({ pondSeed: 79 }))
  assert.deepEqual(full, get({}))
  assert.ok(full[2] > 0)
  for (let i = 0; i < full.length; i += 4) {
    const [x, z, r] = full.slice(i, i + 3)
    if (r === 0) continue
    assert.ok(z - r > 1.54 && z + r < 11.71 && terrain.at(x, z) < 0)
    assert.ok(Math.hypot(x - life.pondX, z - life.pondZ) > r + 0.77)
    for (let j = 0; j < i; j += 4) {
      if (!full[j + 2]) continue
      assert.ok(Math.hypot(x - full[j], z - full[j + 1]) > r + full[j + 2] - 1e-5)
    }
  }
  const dry = { ...terrain, at: () => 1 }
  assert.ok(layout.uniforms(life, dry, 0).slice(24, -24).every(x => x === 0))
})

test('tiny pads reserve enough room for the widest frog, even beside a rock', () => {
  const layout = new PondLayout()
  const s = { ...life, pondX: 0, pondZ: 4, lilyDiameter: 16, lilyPads: 48, lilyBlooms: 10, frogs: 6, frogLength: 32 }
  const terrain = {
    spacing: .05,
    at(x, z) { return Math.hypot(x - .2, z - 4) < .06 ? 1 : -1 },
  }
  const sites = layout.uniforms(s, terrain, 0).slice(24, -24)
  const still = new PondLayout().uniforms({ ...s, frogLength: 5, frogs: 0 }, terrain, 0)
  assert.deepEqual(sites, still.slice(24, -24), 'control edits must leave the pond in place')
  for (let i = 0; i < 12; i++) {
    const [x, z, radius] = sites.slice(4 * i)
    assert.ok(radius > 0, 'room for both perches')
    assert.ok(Math.hypot(x - .2, z - 4) > .23)
    for (let j = 48; j < 58; j++) {
      const [u, v, r] = sites.slice(4 * j)
      if (r) assert.ok(Math.hypot(x - u, z - v) > .23 + r)
    }
  }
  assert.equal(m.identify(48, s).label, 'Frog')
  assert.equal(m.zoneForTag(48), 'Props')
})

test('landing holds the launch heading while the forefeet take the weight', () => {
  const layout = new PondLayout()
  const terrain = { spacing: .094, at: () => -2 }
  const sample = time => layout.uniforms(life, terrain, time).slice(-24, -20)
  let landed = 0, previous = sample(0)
  for (let i = 1; i <= 2400; i++) {
    const time = i / 120
    const now = sample(time)
    if (now[3] && previous[2] !== 0) {
      const turn = angle => Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)))
      assert.ok(turn(now[1] - previous[1]) < 1e-5)
      assert.ok(turn(sample(time + .1)[1] - now[1]) < 1e-5)
      assert.equal(now[0], now[3] < 0 ? 1 : 0)
      assert.equal(Math.abs(now[2]), 0)
      landed++
    }
    previous = now
  }
  assert.ok(landed >= 2)
})

test('Long and twisted falls leave an open plunge pool', () => {
  const layout = new PondLayout()
  const terrain = { spacing: 0.094, at: () => -2 }
  const get = patch => layout.uniforms({
    ...life, pondX: -0.53, pondZ: 2, wind: 0, flow: 10.5, ...patch,
  }, terrain, 0).slice(24, -24)
  const short = get({ reach: 1 })
  assert.ok(Math.abs(short[0] + 0.53) < 1e-5 && short[1] === 2)
  const direct = get({ reach: 2 })
  const twisted = get({ reach: 2, fallTwist: 90 })
  assert.notDeepEqual(short, direct)
  assert.notDeepEqual(direct, twisted)
  const center = -3.14 + 2 * 2.23
  for (const array of [direct, twisted]) {
    for (let i = 0; i < array.length; i += 4) {
      const [x, z, r] = array.slice(i, i + 3)
      if (r) assert.ok(Math.hypot(x + 0.53, z - center) > 1.22 + r)
    }
  }
  assert.deepEqual(short, get({ reach: 2, flow: 0 }))
})

test('A hop returns to a nearby site, produces a brief landing pulse and holds on pause', () => {
  const layout = new PondLayout()
  const terrain = { spacing: 0.094, at: () => -1 }
  const sample = (t, settings = life) => Array.from(layout.uniforms(settings, terrain, t).slice(-24, -20))
  let before = sample(0)
  const trips = new Set()
  const splashes = new Set()
  for (let i = 1; i < 900; i++) {
    const frame = sample(i / 60)
    assert.ok(frame.every(Number.isFinite))
    assert.ok(Math.abs(frame[0] - before[0]) < 0.15)
    if (frame[2]) trips.add(Math.sign(frame[2]))
    if (Math.abs(frame[3]) > 0.8) splashes.add(Math.sign(frame[3]))
    assert.ok(frame[0] >= 0 && frame[0] <= 1)
    if (frame[2]) assert.ok(frame[0] > 0 && frame[0] < 1)
    before = frame
  }
  assert.deepEqual(trips, new Set([1, -1]))
  assert.deepEqual(splashes, new Set([1, -1]))
  const quiet = { ...life, frogHops: 0 }
  assert.deepEqual(sample(0, quiet), sample(333.19, quiet))
  const sim = new m.Simulation()
  sim.time = 4.83
  sim.paused = true
  const held = sample(sim.time)
  sim.advance(0.1, life)
  assert.deepEqual(sample(sim.time), held)
})

test('The frog mesh has its own eyes, limb joints and toes at every detail level', () => {
  for (let level = 0; level <= 2; level++) {
    const { vertices: mesh, indices } = frog(level)
    assert.equal(mesh.length % 8, 0)
    const count = mesh.length / 8
    assert.ok(count < [1800, 5100, 9300][level])
    assert.equal(indices.length % 3, 0)
    assert.ok(indices.every(i => i < count))
    assert.ok(indices.length > count * 4)
    assert.ok(mesh.every(Number.isFinite))
    const parts = new Set()
    for (let i = 0; i < mesh.length; i += 8) {
      parts.add(mesh[i + 6])
      assert.ok(Math.abs(Math.hypot(mesh[i + 3], mesh[i + 4], mesh[i + 5]) - 1) < 1e-5)
    }
    assert.deepEqual(parts, new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]))
  }
})

test('Both corneas meet their lids and all four feet rest on a common plane', () => {
  for (let level = 0; level <= 2; level++) {
    const { vertices, indices } = frog(level)
    const lid = new Set()
    const rim = [0, 0]
    const soles = [Infinity, Infinity, Infinity, Infinity]
    for (let i = 0; i < vertices.length; i += 8) {
      const [x, y, z, , , , part] = vertices.subarray(i, i + 8)
      const side = Number(x > 0)
      if (part === 1) lid.add([x, y, z].join())
      if (part === 6 || part === 9) {
        const foot = side + (part === 9 ? 2 : 0)
        soles[foot] = Math.min(soles[foot], y)
      }
    }
    for (let i = 0; i < vertices.length; i += 8) {
      if (vertices[i + 6] !== 2) continue
      const [x, y, z] = vertices.subarray(i, i + 3)
      if (lid.has([x, y, z].join())) rim[Number(x > 0)]++
    }
    assert.ok(rim[0] >= 12 && rim[0] === rim[1])
    assert.ok(soles.every(y => y >= 0 && y <= 0.004))
    // A triangle spanning two rigid parts would stretch across the hinge.
    for (let i = 0; i < indices.length; i += 3) {
      const part = vertices[indices[i] * 8 + 6]
      assert.equal(vertices[indices[i + 1] * 8 + 6], part)
      assert.equal(vertices[indices[i + 2] * 8 + 6], part)
    }
  }
})

test('Blade, whorl and stalk indices stay inside their grids and improve with quality', () => {
  const grid = (indices, parts) => {
    let offset = 0, first = 0
    for (const [n, columns, rows] of parts) {
      for (let section = 0; section < n; section++) {
        const end = first + (columns + 1) * (rows + 1)
        const next = offset + columns * rows * 6
        const strip = indices.subarray(offset, next)
        assert.ok(strip.every(i => i >= first && i < end))
        assert.equal(new Set(strip).size, end - first)
        first = end
        offset = next
      }
    }
    assert.equal(indices.length, offset)
    return first
  }
  let before = 0
  for (let level = 0; level <= 2; level++) {
    const leaves = grid(padGrid(level), [[1, 40 + 36 * level, 6 + 3 * level]])
    const flowers = grid(blossomGrid(level), [
      [24, 4 + 2 * level, 6 + 4 * level], [24, 3 + level, 2 + level], [1, 12, 2], [1, 12, 4],
    ])
    assert.ok(leaves + flowers > before)
    before = leaves + flowers
  }
})

test('Indexed props upload once per species and quality, share mirror data and release it', () => {
  const buffers = [], calls = []
  const props = new m.PropPass(item => item.id, data => {
    const buf = { data, size: data.byteLength, destroyed: 0, destroy() { this.destroyed++ } }
    buffers.push(buf)
    return buf
  }, m.sceneProps.filter(item => item.module === 'pond'))
  let name, bound
  const pass = {
    setPipeline(p) { name = p },
    setIndexBuffer(b, format) {
      assert.equal(format, 'uint32')
      assert.ok(b.data instanceof Uint32Array)
      bound = b
    },
    setVertexBuffer(i, b) {
      assert.equal(i, 0)
      assert.equal(name, 'frogs')
      assert.ok(b.data instanceof Float32Array)
    },
    drawIndexed(size, count) {
      assert.equal(size, bound.data.length)
      calls.push([name, bound, size, count])
    },
  }
  try {
    for (const quality of ['Low', 'High', 'Ultra']) {
      const s = { ...life, quality }
      props.warm(s, 0, () => {})
      calls.length = 0
      props.draw(pass, s, 0)
      props.draw(pass, s, 0, true)
      assert.equal(calls.length, 6)
      assert.deepEqual(calls.slice(0, 3), calls.slice(3))
    }
    assert.equal(buffers.length, 3 * 4)
  } finally {
    props.destroy()
    assert.ok(buffers.every(b => b.destroyed === 1))
  }
})

test('A paused photo, a miniature and the full view reuse sites under terrain shadows', () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({
    lilyPads: 15, lilyBlooms: 4, frogs: 3, shadows: true, quality: 'Ultra',
  })
  const preview = renderer.preview(output.format, s)
  const photo = device.createTexture({ size: [384, 216], format: 'rgba16float' })
  const plan = m.photoPlan(384, 216, { edge: 0, samples: 2, budget: 'Small' }, {
    maxTextureDimension2D: 384, maxBufferSize: 384 * 216 * 16, maxStorageBufferBindingSize: 384 * 216 * 16,
  })
  const sample = rig.exposure(plan, m.photoSample(plan, 0, 0))
  sim.paused = true
  sim.time = 3.72
  try {
    let first
    for (const [stage, camera, image, quality] of [
      [renderer, rig, output, 'Ultra'], [preview, rig, output, 'Low'], [renderer, sample, photo, 'Ultra'],
    ]) {
      device.log.draws.length = device.log.uniforms.length = 0
      stage.render(image, camera, sim, { ...s, quality }, 0, undefined, 'rgba8unorm')
      const main = device.log.uniforms.find(row => row.length === globalsLength)
      const leaps = readGlobal(main, 'pondLeaps')
      first ??= leaps
      assert.deepEqual(leaps, first)
      for (const vertex of ['frogVS', 'blossomVS', 'padVS'])
        assert.ok(device.log.draws.some(([name]) => name === vertex))
      if (image === output && stage === renderer)
        assert.ok(device.log.draws.some(([name]) => name === 'shadowVS'))
    }
  } finally {
    preview.destroy()
    renderer.destroy()
    photo.destroy()
    maps.destroy()
    output.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('The optional pond pass shares wave state, probe tags, reflected geometry and cleanup', () => {
  const state = setup({ quality: 'High', reflection: 100, model: 'Physical' })
  const { s, device, sim, renderer, output, maps, rig } = state
  const { log } = device
  const render = (patch) => {
    log.draws.length = log.uniforms.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return log.draws.filter(([v]) => ['padVS', 'blossomVS', 'frogVS'].includes(v))
  }
  const on = { lilyPads: 14, lilyBlooms: 3, frogs: 2, pondScum: 34, duckweed: 62 }
  try {
    assert.deepEqual(render(pond.defaults), [])
    assert.equal(renderer.pond, undefined)
    assert.deepEqual(render({ ...on, hardFloor: true }), [])
    const main = render(on)
    assert.equal(main.length, 6)
    assert.deepEqual(main.slice(0, 3), main.slice(3))
    assert.deepEqual(main.slice(0, 3).map(([,,, count]) => count), [14, 3, 2])
    const frames = log.uniforms.filter(row => row.length === globalsLength)
    assert.equal(frames.length, 2)
    for (const field of ['pondSites', 'pondLife', 'pondLeaps', 'pondFilm']) {
      assert.deepEqual(readGlobal(frames[0], field), readGlobal(frames[1], field))
    }
    for (const tag of [38, 39, 40, 48]) {
      assert.ok(m.identify(tag, life).label)
      assert.equal(m.zoneForTag(tag), tag === 48 ? 'Props' : 'Plants')
    }
    assert.deepEqual(render(pond.defaults), [])
    assert.ok(readGlobal(log.uniforms.find(row => row.length === globalsLength), 'pondLife').every(x => !x))
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
    assert.equal(log.live, 0)
  }
})
