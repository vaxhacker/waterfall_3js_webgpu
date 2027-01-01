import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { deviceForAudit, m } from './gpu-commands.mjs'

test('museum controls remain live in earlier scenes and request only matching architecture', () => {
  const legacy = { ...m.defaults }
  for (const [key, [, low, high, step]] of Object.entries(m.reliefs.controls)) {
    delete legacy[key]
    assert.ok(m.assignable(key), key)
    assert.ok(m.reliefs.advice[key], key)
    assert.equal(m.fieldKey({ ...legacy, [key]: low }), m.fieldKey({ ...legacy, [key]: high }))
    assert.throws(() => m.validateSettings({ ...m.defaults, [key]: high + step }))
  }
  assert.deepEqual(m.validateSettings(legacy), m.defaults)
  const on = { ...m.defaults, museumRelief: 88 }
  assert.equal(m.defaults.museumRelief, 0)
  assert.equal(m.reliefMask(on), 0)
  assert.equal(m.reliefCredit(on), '')
  const gate = { ...on, courtWalls: 1, stoneGateway: 1, rainTemple: 1 }
  assert.equal(m.reliefMask(gate), 7)
  assert.equal(m.reliefMask({ ...gate, museumRelief: 0 }), 0)
  assert.equal(m.reliefMask({ ...gate, region: 'Pyramids' }), 15)
  assert.equal(m.reliefMask({ ...gate, region: 'Pyramids', cityBasin: 1 }), 7)
  assert.equal(m.reliefMask({ ...gate, region: 'Ancient ruins' }), 23)
  assert.equal(m.reliefMask({ ...gate, region: 'Ancient ruins', resortEnabled: true }), 7)
})

test('the preview mesh packs each photograph on one fitted stone with the expected orientation', () => {
  for (const [scene, name, axis, sign] of [
    ['The Flooded Ballcourt', 'brow', 0, -1],
    ['The White Causeway', 'lintel', 1, -1],
    ['Orchid Gate', 'column', 2, 1],
    ['Giza · Nile Above the Stars', 'ship', 2, 1],
    ['The Sunken Forum', 'cornice', 2, 1],
  ]) {
    const index = m.presets.findIndex((s) => s.name === scene)
    assert.ok(index >= 0, scene)
    const s = { ...m.preset(index), museumRelief: 90 }
    const layer = m.reliefOrder.indexOf(name)
    assert.equal(m.reliefMask(s), 1 << layer)
    assert.ok(m.reliefCredit(s).includes(m.reliefSources[name][1]))
    const { vertices, solidCount } = m.landscapes.read(s, true)
    let fronts = 0, facing = 0, socket = 0
    for (let i = 0; i < solidCount * 8; i += 8) {
      if (vertices[i + 6] === m.reliefSetting) socket++
      if (vertices[i + 6] !== m.reliefMaterial) continue
      const code = vertices[i + 7]
      assert.ok(Number.isInteger(code) && code >= 0 && code < 2 ** 24)
      assert.equal(code >> 21, layer)
      if ((code & (1 << 20)) === 0) continue
      const u = code & 1023, v = (code >> 10) & 1023
      assert.ok(u > 0 && u < 1023 && v > 0 && v < 1023, name)
      facing += sign * vertices[i + 3 + axis]
      fronts++
    }
    assert.equal(socket > 0, name === 'ship')
    assert.ok(fronts >= 36 && facing > 0.5 * fronts, scene)
  }
})

test('the five photographs are local JPEGs covered by the asset credits', async () => {
  const notices = await readFile('packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt', 'utf8')
  let bytes = 0
  for (const file of m.reliefFiles) {
    const source = await readFile(`packages/waterfall-core/public/${file}`)
    bytes += source.byteLength
    assert.equal(source.readUInt16BE(0), 0xffd8)
    assert.ok(notices.includes(file), file)
  }
  assert.ok(bytes < 600 * 1024, bytes)
})

test('museum JPEGs share the stream, load once on demand and remain optional on every device', async (t) => {
  const uploads = [], decoded = []
  const file = m.reliefFiles.indexOf('museum/DT256967.jpg')
  const corrupt = m.reliefFiles[file]
  const embedded = Object.fromEntries(m.reliefFiles.map((path) => [path, `data:image/jpeg;base64,${path}`]))
  let offline = false
  const browser = {
    window: { setTimeout },
    document: {
      getElementById: (id) => id === 'cascade-museum' && offline ? { textContent: JSON.stringify(embedded) } : null,
    },
    fetch: async (src) => {
      decoded.push(src)
      return { blob: async () => src }
    },
    createImageBitmap: async (file, options) => {
      if (file.endsWith(corrupt)) throw Error('Missing image')
      return { width: options.resizeWidth ?? 1200, height: options.resizeHeight ?? 900, close() {} }
    },
  }
  const original = Object.getOwnPropertyDescriptors(globalThis)
  t.after(() => {
    for (const key of Object.keys(browser)) {
      if (original[key]) Object.defineProperty(globalThis, key, original[key])
      else delete globalThis[key]
    }
  })
  Object.assign(globalThis, browser)
  const failures = []
  const warn = console.warn
  t.mock.method(console, 'warn', (message, layer, error) => {
    if (message === 'Keeping plain masonry') failures.push([layer, error.message])
    else warn(message, layer, error)
  })
  for (const side of [512, 1024, 2048]) {
    offline = side === 1024
    decoded.length = uploads.length = 0
    const gpu = deviceForAudit()
    gpu.queue.onSubmittedWorkDone = async () => {}
    gpu.queue.copyExternalImageToTexture = (source, dest, size) => {
      uploads.push([source.source.width, source.origin, dest.origin, size])
    }
    const maps = m.atlas(gpu, side)
    const stream = new m.MaterialStream(gpu, maps, () => {})
    const settle = () => stream.settle(new AbortController().signal)
    const base = { ...m.defaults, backdrop: m.horizons[0], orreryEnabled: false, planet: 0, moon: 0 }
    const s = { ...base, museumRelief: 90 }
    stream.request(s)
    stream.request({ ...base, region: 'Ancient ruins' })
    await settle()
    assert.equal(decoded.length, 0)
    assert.equal(stream.reliefView, undefined)
    assert.equal(gpu.log.live, 1)
    stream.request({ ...s, region: 'Pyramids' })
    await settle()
    assert.equal(decoded.length, 2, 'retry a missing JPEG once')
    const index = maps.size[2] + file
    assert.deepEqual(failures.splice(0), [[index, 'Missing image'], [index, 'Missing image']])
    assert.equal(stream.reliefReady, 0)
    assert.equal(stream.reliefView, undefined)
    const scene = { ...s, region: 'Ancient ruins' }
    stream.request(scene)
    stream.request(scene)
    await settle()
    stream.request(scene)
    await settle()
    const width = side / 4
    assert.equal(decoded.length, 3)
    assert.equal(decoded[2], offline ? embedded[m.reliefFiles[4]] : m.reliefFiles[4])
    assert.equal(stream.reliefReady, 16)
    assert.equal(stream.mask, 0)
    assert.deepEqual(stream.reliefView.texture.size, [width, width, 5])
    assert.equal(stream.reliefView.texture.mipLevelCount, Math.log2(width) + 1)
    assert.deepEqual(uploads, [[width * 2, [width / 2, width / 2], [0, 0, 4], [width, width]]])
    stream.stop()
    maps.destroy()
    assert.equal(gpu.log.live, 0)
  }
  assert.deepEqual(failures, [])
})
