import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { deviceForAudit, m } from './gpu-commands.mjs'

test('an actual touch screen gets a smaller atlas without penalizing a narrow desktop window', () => {
  for (const [w, h, coarse, hover, expected] of [
    [390, 844, true, false, true],
    [844, 390, true, true, true],
    [820, 1180, true, false, true],
    [1024, 1366, true, false, true],
    [1920, 1080, true, false, false],
    [820, 1180, true, true, false],
    [390, 844, false, false, false],
    [0, 768, true, false, false],
  ]) {
    assert.equal(m.touchScreen(w, h, coarse, hover), expected)
  }
  for (const phone of [true, false]) {
    assert.equal(m.materialSide(phone), phone ? 1024 : 2048)
    assert.equal(m.materialSide(phone, m.deviceProfiles.Unrestricted), 2048)
    assert.equal(m.materialSide(phone, m.deviceProfiles['Ultra light']), 512)
    assert.equal(m.materialSide(phone, m.deviceProfiles.Battery), 512)
    assert.equal(m.materialSide(phone, m.deviceProfiles.Laptop), 1024)
    assert.equal(m.materialSide(phone, m.deviceProfiles['Detail 30']), phone ? 1024 : 2048)
  }
})
test('software uses a bounded texture set while transient hardware hints leave room to recover', () => {
  for (const fallback of [true, false]) {
    for (const touch of [false, true]) {
      const fit = new m.AutoFit(fallback, 0, touch)
      assert.equal(m.materialSide(touch, fit.limits, !fit.software), fallback ? 512 : touch ? 1024 : 2048)
      assert.equal(m.materialSide(touch, m.deviceProfiles.Unrestricted), 2048)
    }
  }
})
test('Auto fit still starts High, respects measured downshifts, and stops at HD on handhelds', () => {
  const fast = (fit) => {
    for (let i = 0; i <= 60 * 120; i++) fit.sample((1000 * i) / 120, 3)
  }
  for (const phone of [true, false]) {
    const fit = new m.AutoFit(false, undefined, phone)
    assert.equal(fit.limits.quality, 'High')
    fast(fit)
    assert.equal(fit.limits.edge, phone ? 1920 : 3840)
    for (let i = 1; i <= 20 * 15; i++) fit.sample(60000 + (1000 * i) / 15, 63)
    assert.ok(fit.limits.edge < 1920)
  }
  const low = new m.AutoFit(true, undefined, true)
  fast(low)
  assert.equal(low.limits.edge, 960)
})
test('a failed atlas is released and every allocation scope is paired, even on a thrown exception', async () => {
  const calls = []
  let active = 0,
    available = 512
  const gpu = {
    pushErrorScope(type) {
      assert.equal(type, 'out-of-memory')
      assert.equal(++active, 1)
    },
    createTexture({ size: [w, h, n], mipLevelCount }) {
      assert.equal(w, h)
      assert.equal(n, 24)
      assert.equal(mipLevelCount, Math.log2(w) + 1)
      calls.push(w)
      return {
        width: w,
        destroy() {
          calls.push(-w)
        },
      }
    },
    async popErrorScope() {
      assert.equal(--active, 0)
      return calls.at(-1) > available ? { message: 'test allocation failure' } : null
    },
  }
  assert.equal((await m.allocateAtlas(gpu, 2048)).width, 512)
  assert.deepEqual(calls, [2048, -2048, 1024, -1024, 512])
  available = 0
  calls.length = 0
  await assert.rejects(m.allocateAtlas(gpu, 1024), /smallest texture set/)
  assert.deepEqual(calls, [1024, -1024, 512, -512])
  await assert.rejects(
    m.allocateAtlas(
      {
        ...gpu,
        createTexture() {
          throw Error('device unavailable')
        },
      },
      1024,
    ),
    /device unavailable/,
  )
  assert.equal(active, 0)
})

// Read only the headers. Lossy layers with alpha have VP8X canvas metadata.
function dimensions(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  switch (bytes.toString('ascii', 12, 16)) {
    case 'VP8X':
      return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)]
    case 'VP8L': {
      const dimensions = bytes.readUInt32LE(21)
      return [(dimensions & 16383) + 1, ((dimensions >>> 14) & 16383) + 1]
    }
    case 'VP8 ':
      return [bytes.readUInt16LE(26) & 16383, bytes.readUInt16LE(28) & 16383]
    default:
      throw Error('Unknown map format')
  }
}
test('every shipped full atlas and galaxy layer has a correctly sized compact counterpart', async () => {
  const folder = new URL('../src/materials/', import.meta.url)
  const originals = (await readdir(folder))
    .filter((name) => name.endsWith('.webp') && name !== 'start.webp')
    .sort()
  const files = (await readdir(new URL('compact/', folder))).filter((name) => name.endsWith('.webp')).sort()
  assert.equal(originals.length, 25)
  assert.deepEqual(
    files,
    originals.map((name) => 'compact-' + name),
  )
  let compact = 0,
    full = 0
  for (const name of originals) {
    const image = await readFile(new URL('compact/compact-' + name, folder))
    assert.deepEqual(dimensions(image), name === 'galaxy.webp' ? [2048, 1024] : [1024, 1024], name)
    compact += image.length
    full += (await readFile(new URL(name, folder))).length
  }
  assert.ok(compact < full / 3)
  console.log('All material downloads (bytes)', { compact, full })
})

test('rectangular panoramas fill the final 1 × 1 mip even when one axis reaches one first', () => {
  const gpu = deviceForAudit()
  const texture = m.atlas(gpu, 512)
  const stream = new m.MaterialStream(gpu, texture, () => {})
  for (const size of [[2048, 1024], [1024, 512], [512, 512], [1, 16]]) {
    const mipLevelCount = Math.log2(Math.max(...size)) + 1
    const panorama = gpu.createTexture({ size, mipLevelCount })
    panorama.mipLevelCount = mipLevelCount
    gpu.log.dispatches.length = 0
    stream.mipmaps(0, 1, 0, panorama)
    assert.equal(gpu.log.dispatches.length, mipLevelCount - 1)
    assert.ok(gpu.log.dispatches.every(([, x, y]) => x > 0 && y > 0))
    assert.deepEqual(gpu.log.dispatches.at(-1).slice(1), [1, 1, 1])
    panorama.destroy()
  }
  stream.stop()
  texture.destroy()
  assert.equal(gpu.log.live, 0)
})

test('the 512 atlas shares one completion fence and stays on the starter mips until it resolves', async t => {
  const gpu = deviceForAudit()
  const texture = m.atlas(gpu, 512)
  const redraw = []
  const stream = new m.MaterialStream(gpu, texture, () => redraw.push(stream.mask))
  const starter = stream.view
  const uploaded = []
  const gate = {}
  let count = 0
  const submitted = new Promise(resolve => {
    gpu.queue.onSubmittedWorkDone = () => {
      count++
      resolve()
      return new Promise(done => { gate.release = done })
    }
  })
  gpu.queue.copyExternalImageToTexture = (_source, dest) => uploaded.push(dest.origin[2])
  const browser = {
    window: { setTimeout },
    Image: class { async decode() {} },
    createImageBitmap: async (_image, options) => ({
      width: options.resizeWidth ?? 1536, height: options.resizeHeight ?? 1024, close() {},
    }),
  }
  for (const [name, value] of Object.entries(browser)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else delete globalThis[name]
    })
    Object.defineProperty(globalThis, name, { value, configurable: true })
  }
  const controller = new AbortController()
  try {
    await stream.prepare()
    uploaded.length = 0
    const settled = stream.settle(controller.signal)
    try {
      await submitted
      assert.deepEqual(uploaded, Array.from({ length: 12 }, (_, i) => i))
      assert.equal(stream.detailed, false)
      assert.equal(stream.view, starter)
      assert.deepEqual(redraw, [])
    } finally {
      gate.release()
    }
    await settled
    assert.equal(count, 1)
    assert.equal(stream.detailed, true)
    assert.notEqual(stream.view, starter)
    assert.deepEqual(redraw, [4095])
  } finally {
    stream.stop()
    texture.destroy()
  }
})
