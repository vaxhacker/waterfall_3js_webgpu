import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { deviceForAudit, globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const forms = ['Regular hemp', 'Low screen of green', 'Tall stand', 'Northern Lights', 'Indica', 'Sativa']
const details = ['hempWidth', 'hempFlower', 'hempResin', 'hempFiber', 'hempTint']
// Hemp Garden as it was saved before the forms existed, whatever form the scene itself has now.
const old = { ...m.preset(m.sceneIndex('Hemp Garden')) }
for (const key of ['hempForm', ...details]) delete old[key]
const garden = m.validateSettings(old)

test('saved hemp looks round-trip and older scenes keep the original canopy', () => {
  assert.equal(garden.hempForm, 'Classic fans')
  for (const key of details) assert.equal(garden[key], m.defaults[key])
  assert.throws(() => m.validateSettings({ ...garden, hempForm: 'Other' }))
  for (const key of details) {
    const [, lo, hi] = m.controls[key]
    for (const value of [lo - 0.01, hi + 0.01]) assert.throws(() => m.validateSettings({ ...garden, [key]: value }))
  }
  const tour = m.tours.find(({ name }) => name === 'Hemp Forest')
  assert.equal(tour.cues.length, forms.length)
  for (const [i, { scene }] of tour.cues.entries()) {
    const s = m.preset(m.sceneIndex(scene))
    assert.equal(s.hempForm, forms[i])
    assert.ok(s.foliage && s.hemp > 0 && s.hempFlower > 0)
    const targets = m.macros(s).flatMap((part) => part.targets.map((t) => t.key))
    for (const key of details) assert.ok(targets.includes(key), scene + ' · ' + key)
    const text = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
    const read = m.restoreScene(text, new m.CameraRig(), new m.Simulation()).settings
    for (const key of ['hempForm', ...details]) assert.equal(read[key], s[key])
  }
})

test('Hemp Forest keeps its pitch as birds give way to keys, paired glass and evening insects', () => {
  const tour = m.tours.find(({ name }) => name === 'Hemp Forest')
  const parts = tour.cues.map(({ scene }) => m.preset(m.sceneIndex(scene)))
  assert.equal(new Set(parts.map((s) => s.audioRoot)).size, 1)
  const [buds, fans, stems, flowers, mist, dusk] = parts
  assert.ok(buds.audioBirdsong && buds.audioSongPan > 0)
  assert.ok(fans.audioSynth && stems.audioChoir > fans.audioChoir)
  assert.ok(flowers.audioEuclid && !flowers.audioMixRingsMute)
  assert.equal(flowers.audioRing1Pulses + flowers.audioRing2Pulses + flowers.audioRing3Pulses, 2)
  assert.equal(flowers.audioRing2Pitch - flowers.audioRing1Pitch, 7)
  assert.ok(mist.audioGrains > 0 && !mist.audioMixGrainsMute && !mist.audioMixGrainsBypass)
  assert.ok(mist.audioMixGrainsAir < 0 && mist.audioMixGrainsAirHz < flowers.audioMixGrainsAirHz)
  assert.ok(dusk.audioCrickets && !dusk.audioCalls)
})

// Include the packed offsets in the position. Matching only the rest
// positions can miss cracks that open up as fullness changes.
function checkFlowers(vertices, { first, end }, miniature) {
  const edges = new Map(), folds = new Set(), threads = []
  const key = (i) => [vertices[i], vertices[i + 1], vertices[i + 2], vertices[i + 7] & 0x1fffff].join(',')
  for (let i = first * 8; i < end * 8; i += 24) {
    const part = vertices[i + 7] >> 21
    if (part < 4 || part === 7) continue
    const face = [key(i), key(i + 8), key(i + 16)]
    if (part === 6) {
      threads.push(face)
      continue
    }
    for (const [j, a] of face.entries()) {
      const b = face[(j + 1) % 3]
      folds.add(a)
      assert.notEqual(a, b)
      const edge = a < b ? `${a}/${b}` : `${b}/${a}`
      edges.set(edge, (edges.get(edge) ?? 0) + 1)
    }
  }
  assert.ok(edges.size > 0)
  for (const count of edges.values()) assert.equal(count, 2, 'Every edge of a bract joins two faces')
  assert.equal(threads.length === 0, miniature)
  // Filaments run from the bract outwards. Each triangle must share a
  // position with the closed surface or a previous filament triangle.
  for (const face of threads) {
    assert.ok(face.some((corner) => folds.has(corner)))
    for (const corner of face) folds.add(corner)
  }
}

test('each canopy keeps the same sites, density runs and root anchors within the Classic triangle budget', () => {
  const key = m.fieldKey(garden)
  for (const miniature of [true, false]) {
    const original = m.landscapes.read(garden, miniature)
    assert.ok(original.hemp.length > 5)
    const heights = []
    for (const hempForm of forms) {
      const s = { ...garden, hempForm }
      assert.notEqual(m.fieldKey(s), key)
      assert.equal(m.fieldKey(s), m.fieldKey({ ...s, hemp: 0, hempWidth: 1.3, hempFlower: 16, hempResin: 2,
        hempTint: 98, hempFiber: 0, hempFlex: 0.1, hempHeight: 2, hempLeaf: 1.3 }))
      const { vertices: v, hemp, solidCount, withoutHemp } = m.landscapes.read(s, miniature)
      checkFlowers(v, hemp[0], miniature)
      assert.equal(solidCount, original.solidCount)
      assert.equal(withoutHemp, original.withoutHemp)
      assert.ok(v.byteLength <= original.vertices.byteLength, hempForm)
      assert.deepEqual(hemp.map((r) => r.threshold), original.hemp.map((r) => r.threshold))
      let high = 0
      for (const [index, { first, end, threshold }] of hemp.entries()) {
        const [x, y, z] = original.vertices.slice(original.hemp[index].first * 8 + 3, original.hemp[index].first * 8 + 6)
        const heads = []
        const rings = []
        const parts = new Set()
        for (let i = first * 8; i < end * 8; i += 8) {
          if (v[i + 3] !== x || v[i + 4] !== y || v[i + 5] !== z || v[i + 6] - 10 !== threshold)
            assert.fail('A moving component changed its root or culling threshold')
          const code = v[i + 7]
          if (!Number.isInteger(code) || code <= 0 || code >= 2 ** 24) assert.fail('Invalid packed finish')
          high = Math.max(high, v[i + 1] - y)
          if (code < (1 << 23)) {
            if ((code >> 18) === 24 && ((code >> 16) & 3) === 3)
              rings.push([v[i], v[i + 1], v[i + 2]])
            continue
          }
          parts.add((code >> 21) & 3)
          // Decode the same offsets the GPU uses to shrink a cluster. A
          // damaged sign or overflow detaches only one corner from its stem.
          const a = v[i] - (((code >> 14) & 127) - 64) / 288
          const b = v[i + 1] - (((code >> 7) & 127) - 35) / 240
          const c = v[i + 2] - ((code & 127) - 64) / 288
          if (!heads.some(([u, w, d]) => (a - u) ** 2 + (b - w) ** 2 + (c - d) ** 2 < 0.007 ** 2))
            heads.push([a, b, c])
        }
        assert.deepEqual([...parts].sort(), miniature ? [0, 1, 3] : [0, 1, 2, 3])
        assert.ok(heads.length >= 5 && heads.length <= 7)
        for (const [a, b, c] of heads)
          assert.ok(rings.some(([u, w, d]) => Math.hypot(a - u, b - w, c - d) < 0.008), hempForm)
      }
      heights.push(high)
    }
    assert.ok(heights[1] < 1 && heights[2] > 3)
    assert.ok(heights[4] < heights[3] && heights[3] < heights[5])
  }
})

test('each detailed stand has a grounded collar and petiole normals perpendicular to the shoot', () => {
  const tour = m.tours.find(({ name }) => name === 'Hemp Forest')
  for (const { scene } of tour.cues) {
    const { vertices: v, terrain, hemp } = m.landscapes.read(m.preset(m.sceneIndex(scene)), false)
    assert.ok(hemp.length > 0, scene)
    for (const { first, end } of hemp) {
      const [x, y, z] = v.subarray(first * 8 + 3, first * 8 + 6)
      const bank = terrain.at(x, z)
      assert.ok(Math.abs(bank - y - 0.074) < 1e-6, scene)
      // Intersect the first two rings with the bank plane at the root.
      // They must flare past the stem on both sides of the sample.
      const collarEnd = first * 8 + 2 * 6 * 2 * 24 // two rings, six sides, two triangles per side
      let quadrants = 0, petioles = 0
      for (let i = first * 8; i < end * 8; i += 24) {
        const code = v[i + 7]
        if (code >= (1 << 23) || ((code >> 16) & 3) !== 3) continue
        if (i < collarEnd) {
          for (const j of [i, i + 8, i + 16]) {
            const k = j === i + 16 ? i : j + 8
            const t = (bank - v[j + 1]) / (v[k + 1] - v[j + 1])
            if (!(t >= 0 && t <= 1)) continue
            const dx = v[j] + t * (v[k] - v[j]) - x
            const dz = v[j + 2] + t * (v[k + 2] - v[j + 2]) - z
            if (Math.hypot(dx, dz) > 0.017) quadrants |= 1 << (Number(dx > 0) + 2 * Number(dz > 0))
          }
        }
        // Only the short fan stems run base to tip in one segment.
        if ((code >> 18) !== 0 || (v[i + 15] >> 18) !== 24) continue
        const angle = ((code >> 10) & 63) * Math.PI / 32
        const up = (((code >> 5) & 31) - 16) / 15
        const dx = v[i + 8] - v[i], dy = v[i + 9] - v[i + 1], dz = v[i + 10] - v[i + 2]
        const dot = Math.sqrt(1 - up * up) * (Math.cos(angle) * dx + Math.sin(angle) * dz) + up * dy
        assert.ok(Math.abs(dot) < 0.08 * Math.hypot(dx, dy, dz), scene)
        petioles++
      }
      assert.equal(quadrants, 15, scene)
      assert.ok(petioles > 0, scene)
    }
  }
})

// A few of these plants carry the whole picture. Their places come from the
// stones of a computer on every land, see stalkGround() in planting.ts.
test('hemp and bamboo close to the camera stand in the same places on an iPhone and in a small picture', () => {
  // Every stalk of a land once, by the root that all its corners carry.
  const stalks = ({ vertices: v }, hemp) => {
    const found = new Map()
    for (let i = 0; i < v.length; i += 24) {
      const kind = Math.floor(v[i + 6])
      if (kind !== 11 && !(kind === 10 && v[i + 6] - 10 < hemp / 100)) continue
      const [x, y, z] = v.subarray(i + 3, i + 6)
      found.set(`${x},${z}`, { x, y, z, id: kind === 10 ? v[i + 6] : 'bamboo' })
    }
    return [...found.values()]
  }
  for (const scene of ['Northern Lights in Bloom', 'Hemp Garden', 'Canopy over Basalt', 'Sativa at Sundown',
    'Cedar Bank Hemp', 'Indica in the Mist', 'Silver Meadow', 'Wind Through Reeds']) {
    const s = regressionScene(m, scene), rig = new m.CameraRig()
    rig.frame(s)
    rig.update(16 / 9, s.fov, 0, s)
    const eye = rig.camera.position, ahead = rig.target.clone().sub(eye).normalize()
    const close = stalks(m.prepare(s), s.hemp).filter(({ x, y, z }) => {
      const way = eye.clone().set(x, y + 1, z).sub(eye)
      return way.length() < 7 && way.normalize().dot(ahead) > 0.8
    })
    assert.ok(close.length > 0, scene)
    for (const [land, miniature, compact] of [['iPhone', false, true], ['small picture', true, false]]) {
      const data = m.prepare(s, miniature, undefined, compact), here = stalks(data, s.hemp)
      for (const { x, y, z } of here)
        assert.ok(Math.abs(data.terrain.at(x, z) - y - 0.074) < 1e-5, `${scene}, ${land}: a stalk is off the ground`)
      // A small picture has fewer hemp plants to begin with.
      const drawn = miniature && m.landscape(s, true)
      const made = drawn && new Set(drawn.roots.map(({ start }) => drawn.vertices[start + 6]))
      for (const plant of close) {
        if (made && plant.id !== 'bamboo' && !made.has(plant.id)) continue
        const away = Math.min(...here.filter(({ id }) => id === plant.id)
          .map(({ x, y, z }) => Math.hypot(x - plant.x, y - plant.y, z - plant.z)))
        assert.ok(away < 0.2, `${scene}, ${land}: a close plant is ${away.toFixed(2)} m away`)
      }
      if (miniature || scene !== 'Hemp Garden') continue
      // The slider changes how many plants are shown, never the land. So one
      // built without hemp must have them in the same places already.
      const none = { ...s, hemp: 0 }
      assert.equal(m.fieldKey(none), m.fieldKey(s))
      assert.deepEqual(stalks(m.prepare(none, false, undefined, true), s.hemp), here)
    }
  }
})

test('live flower and width controls update shadows, while tint, fibers and trichomes reuse them', () => {
  const { s, renderer, device, output, rig, sim, maps } = setup({
    ...garden, hempForm: 'Northern Lights', quality: 'High', reflection: 100, shadows: true,
  })
  try {
    const draw = (changes) => {
      Object.assign(s, changes)
      device.log.draws.length = device.log.uniforms.length = 0
      renderer.render(output, rig, sim, s, 0)
      const frames = device.log.uniforms.filter((a) => a.length === globalsLength)
      assert.equal(frames.length, 2)
      for (const u of frames) {
        const [width, flower, resin, fiber] = readGlobal(u, 'hemp')
        assert.equal(width, Math.fround(s.hempWidth))
        assert.equal(flower, Math.fround(s.hempFlower / 100))
        assert.equal(fiber, Math.fround(s.hempFiber))
        assert.equal(resin > 0, s.hempResin > 0)
        assert.deepEqual(readGlobal(u, 'hempTone'), readGlobal(frames[0], 'hempTone'))
      }
      return device.log.draws.some(([vs]) => vs === 'scanSun')
    }
    assert.ok(draw({}))
    assert.ok(!draw({}))
    assert.ok(draw({ hempFlower: 0 }))
    assert.ok(draw({ hempFlower: 80 }))
    assert.ok(draw({ hempWidth: 1.41 }))
    assert.ok(!draw({ hempFiber: 0, hempTint: 75, hempResin: 0 }))
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('the leaf sheet is compact, has alpha and identifies its CC0 source', async () => {
  const file = 'packages/waterfall-core/src/materials/hemp/fan.webp'
  const data = await readFile(file)
  assert.ok(data.byteLength < 160 * 1024)
  assert.equal(data.toString('ascii', 8, 16), 'WEBPVP8X')
  assert.ok(data[20] & 0x10)
  assert.deepEqual([1 + data.readUIntLE(24, 3), 1 + data.readUIntLE(27, 3)], [1024, 512])
  const notices = await readFile('packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt', 'utf8')
  assert.ok(notices.includes(file))
  assert.ok(notices.includes('https://commons.wikimedia.org/wiki/File:Hemp_Leaf_High_Resolution.jpg'))
})

test('the optional scan loads once, shares its mips and casts a cutout shadow only on detailed forms', async (t) => {
  const decoded = [], uploads = []
  const browser = {
    window: { setTimeout },
    fetch: async (src) => {
      decoded.push(src)
      return { blob: async () => ({}) }
    },
    createImageBitmap: async (_file, options) => {
      assert.equal(options.premultiplyAlpha, 'none')
      return { width: options.resizeWidth ?? 1024, height: options.resizeHeight ?? 512, close() {} }
    },
  }
  for (const [name, value] of Object.entries(browser)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name)
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original)
      else delete globalThis[name]
    })
    Object.defineProperty(globalThis, name, { value, configurable: true })
  }
  const gpu = deviceForAudit()
  gpu.pushErrorScope = () => {}
  gpu.popErrorScope = async () => null
  gpu.queue.onSubmittedWorkDone = async () => {}
  gpu.queue.copyExternalImageToTexture = (source, dest, size) => uploads.push([source.origin, dest.origin, size])
  const maps = await m.loadRock(gpu, () => {}, 512)
  const stream = m.streamedMaps(maps)
  const settle = () => stream.settle(new AbortController().signal)
  const s = { ...garden, backdrop: m.horizons[0], quality: 'Low', planet: 0, moon: 0, orreryEnabled: false,
    shadows: true, sway: 0, hemp: 100, hempForm: 'Indica' }
  const sim = new m.Simulation()
  const rig = new m.CameraRig()
  rig.frame(s)
  rig.update(16 / 9, s.fov, 0, s)
  const output = gpu.createTexture({ size: [640, 360], format: 'rgba8unorm' })
  const renderer = new m.Renderer(gpu, output.format, maps, s)
  try {
    stream.request({ ...s, hemp: 0 })
    stream.request({ ...s, foliage: false })
    stream.request({ ...s, hempForm: 'Classic fans' })
    await settle()
    assert.equal(stream.hempView, undefined)
    assert.equal(decoded.length, 13) // preview plus the twelve terrain layers
    decoded.length = uploads.length = gpu.log.dispatches.length = 0
    const draw = (changes) => {
      Object.assign(s, changes)
      gpu.log.draws.length = gpu.log.uniforms.length = 0
      renderer.render(output, rig, sim, s, 0)
      const uniforms = gpu.log.uniforms.find((u) => u.length === globalsLength)
      const shadow = gpu.log.draws.filter(([vs]) => vs === 'hempSun')
      for (const [, fs, count, , first] of shadow) {
        assert.equal(fs, 'fanCutout')
        assert.ok(count > 0 && first >= renderer.hemp[0].first)
      }
      return [readGlobal(uniforms, 'living')[3], shadow.length > 0]
    }
    assert.deepEqual(draw({}), [0, false])
    stream.request(s)
    await settle()
    const scan = stream.hempView.texture
    assert.deepEqual(scan.size, [1024, 256, 2])
    assert.equal(scan.mipLevelCount, 11)
    assert.deepEqual(uploads, [[[0, 0], [0, 0, 0], [1024, 256]], [[0, 256], [0, 0, 1], [1024, 256]]])
    const mips = gpu.log.dispatches.filter(([pass]) => pass === 'mip')
    assert.equal(mips.length, 10)
    assert.deepEqual(mips.at(-1).slice(1), [1, 1, 2])
    assert.deepEqual(draw({}), [1, true])
    assert.deepEqual(draw({ hempTint: 75, hempResin: 0 }), [1, false])
    // A replacement view changes the cutout binding even at the same detail level.
    const previous = renderer.shadows.fanSun.group
    stream.hempView = scan.createView()
    assert.deepEqual(draw({}), [1, true])
    const current = renderer.shadows.fanSun.group
    assert.notEqual(current, previous)
    assert.equal(current.entries.find(entry => entry.binding === 7).resource, stream.hempView)
    assert.deepEqual(draw({}), [1, false])
    assert.deepEqual(draw({ hempWidth: 1.44 }), [1, true])
    assert.deepEqual(draw({ hemp: 0 }), [0, false])
    assert.deepEqual(draw({ hemp: 32 }), [1, true])
    await settle()
    assert.equal(decoded.length, 1)
    assert.equal(renderer.assets.bankPass().entries.find((entry) => entry.binding === 15).resource.texture, scan)
  } finally {
    renderer.destroy()
    output.destroy()
    stream.stop()
    maps.destroy()
  }
  assert.equal(gpu.log.live, 0)
})

test('a new planting pattern, form or vegetation switch leaves the moving water alone', () => {
  const { s, device, maps, output, rig, sim, renderer } = setup(garden)
  try {
    renderer.render(output, rig, sim, s, 1)
    assert.equal(renderer.reset, false)
    const planted = renderer.terrain
    for (const patch of [{ plantLayout: 'Grove' }, { plantLayout: 'Waterside', hempForm: 'Indica' }, { foliage: false }, {}]) {
      renderer.syncTerrain({ ...s, ...patch }, sim)
      assert.equal(renderer.reset, false, JSON.stringify(patch))
      assert.deepEqual(renderer.terrain.heights, planted.heights)
    }
    // Moving the ground still clears the water that stood on it.
    renderer.syncTerrain({ ...s, basin: s.basin + 1 }, sim)
    assert.equal(renderer.reset, true)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
    device.destroy?.()
  }
})
