import assert from 'node:assert/strict'
import { test } from 'node:test'
import { crc32, inflateSync } from 'node:zlib'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/src/sim/animated.ts'],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  write: false,
})
const { animationPlan, encodeAnimation, latestLoopStart } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

// Independent decoders for the two output profiles. Verify actual pixels,
// looping metadata and frame times without requiring a browser or FFmpeg.
function readAPNG(bytes, width, height) {
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  const frames = []
  const delays = []
  let sequence = 0
  let frameCount
  for (let i = 8; i < bytes.length;) {
    const end = i + 8 + bytes.readUInt32BE(i)
    const type = bytes.toString('ascii', i + 4, i + 8)
    const data = bytes.subarray(i + 8, end)
    assert.equal(crc32(bytes.subarray(i + 4, end)), bytes.readUInt32BE(end), type)
    if (type === 'IHDR') {
      assert.equal(data.readUInt32BE(0), width)
      assert.equal(data.readUInt32BE(4), height)
      assert.deepEqual([...data.subarray(8)], [8, 2, 0, 0, 0])
    } else if (type === 'acTL') {
      frameCount = data.readUInt32BE(0)
      assert.equal(data.readUInt32BE(4), 0)
    } else if (type === 'fcTL') {
      assert.equal(data.readUInt32BE(0), sequence++)
      assert.equal(data.readUInt32BE(4), width)
      assert.equal(data.readUInt32BE(8), height)
      assert.equal(data.readBigUInt64BE(12), 0n)
      delays.push(data.readUInt16BE(20) / data.readUInt16BE(22))
      assert.equal(data.readUInt16BE(24), 0)
    } else if (type === 'IDAT' || type === 'fdAT') {
      assert.equal(type, frames.length ? 'fdAT' : 'IDAT')
      if (frames.length) assert.equal(data.readUInt32BE(), sequence++)
      const scanlines = inflateSync(data.subarray(frames.length ? 4 : 0))
      assert.equal(scanlines.length, height * (1 + width * 3))
      const rgb = Buffer.alloc(width * height * 3)
      let offset = 0
      let pixel = 0
      for (let y = 0; y < height; y++) {
        assert.equal(scanlines[offset++], 1)
        for (let x = 0; x < width * 3; x++) {
          rgb[pixel] = scanlines[offset++] + (x >= 3 ? rgb[pixel - 3] : 0)
          pixel++
        }
      }
      frames.push(rgb)
    } else {
      assert.equal(type, 'IEND')
      assert.equal(end + 4, bytes.length)
    }
    i = end + 4
  }
  assert.equal(frames.length, frameCount)
  assert.equal(bytes.subarray(-8, -4).toString('ascii'), 'IEND')
  return { frames, delays }
}

function readLZW(data, size) {
  const codes = Array.from({ length: 256 }, (_, i) => [i])
  const indices = []
  let bit = 0
  let bits = 9
  let previous
  let resets = 0
  while (true) {
    assert.ok(bit + bits <= data.length * 8, 'missing GIF end code')
    let code = 0
    for (let i = 0; i < bits; i++, bit++) code |= ((data[bit >> 3] >> (bit & 7)) & 1) << i
    if (code === 257) break
    if (code === 256) {
      resets++
      codes.length = 258
      previous = undefined
      bits = 9
      continue
    }
    const run = code === codes.length ? [...previous, previous[0]] : codes[code]
    assert.ok(run)
    indices.push(...run)
    if (previous && codes.length < 4096) {
      codes.push([...previous, run[0]])
      if (codes.length === 2 ** bits && bits < 12) bits++
    }
    previous = run
  }
  assert.equal(indices.length, size)
  return { indices, resets }
}

function readGIF(bytes, width, height) {
  assert.equal(bytes.toString('ascii', 0, 6), 'GIF89a')
  assert.equal(bytes.readUInt16LE(6), width)
  assert.equal(bytes.readUInt16LE(8), height)
  assert.equal(bytes.toString('ascii', 16, 27), 'NETSCAPE2.0')
  assert.deepEqual([...bytes.subarray(27, 32)], [3, 1, 0, 0, 0])
  const frames = []
  const delays = []
  let clears = 0
  let offset = 32
  while (bytes[offset] !== 0x3b) {
    assert.deepEqual([...bytes.subarray(offset, offset + 4)], [0x21, 0xf9, 4, 4])
    delays.push(bytes.readUInt16LE(offset + 4) / 100)
    offset += 8
    assert.equal(bytes[offset], 0x2c)
    assert.equal(bytes.readUInt32LE(offset + 1), 0)
    assert.equal(bytes.readUInt16LE(offset + 5), width)
    assert.equal(bytes.readUInt16LE(offset + 7), height)
    assert.equal(bytes[offset + 9], 0x87)
    offset += 10
    const palette = bytes.subarray(offset, offset + 768)
    offset += 768
    assert.equal(bytes[offset++], 8)
    const blocks = []
    while (bytes[offset]) {
      const length = bytes[offset++]
      blocks.push(bytes.subarray(offset, offset + length))
      offset += length
    }
    offset++
    const { indices, resets } = readLZW(Buffer.concat(blocks), width * height)
    clears += resets
    const rgb = Buffer.alloc(indices.length * 3)
    indices.forEach((index, i) => {
      palette.copy(rgb, i * 3, index * 3, index * 3 + 3)
    })
    frames.push(rgb)
  }
  assert.equal(offset + 1, bytes.length)
  return { frames, delays, clears }
}

const source = { width: 137, height: 89, seconds: 3 }
const settings = { width: 240, fps: 12, seconds: 2, start: 2, format: 'gif' }
for (const format of ['gif', 'apng']) {
  test(`${format} loops, trims, preserves all frame boundaries and encodes distinct images`, async () => {
    const { width, height } = source
    const pixels = new Uint8ClampedArray(width * height * 4)
    const originals = []
    const progress = []
    let seed = 483
    async function read(time, w, h) {
      assert.equal(time, 2 + originals.length / 12)
      assert.deepEqual([w, h], [width, height])
      // A constant image followed by noise exercises repeated runs, 9–12
      // bit dictionary growth, multiple clears and many data sub-blocks.
      for (let i = 0; i < pixels.length; i += 4) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        const key = originals.length ? seed >>> 24 : 0
        pixels[i] = (key & 224) + 7
        pixels[i + 1] = ((key << 3) & 224) + 4
        pixels[i + 2] = ((key << 6) & 192) + 31
        pixels[i + 3] = 255
      }
      originals.push(Buffer.from(pixels.filter((_, i) => i % 4 !== 3)))
      return pixels
    }
    const result = await encodeAnimation(
      source,
      { ...settings, format },
      read,
      new AbortController().signal,
      (done, total) => progress.push([done, total]),
    )
    assert.equal(result.file.type, `image/${format}`)
    assert.equal(result.seconds, 1)
    assert.deepEqual(
      progress,
      Array.from({ length: 12 }, (_, i) => [i + 1, 12]),
    )
    const bytes = Buffer.from(await result.file.arrayBuffer())
    const { frames, delays, clears } = (format === 'gif' ? readGIF : readAPNG)(bytes, width, height)
    assert.deepEqual(frames, originals)
    assert.equal(delays.length, 12)
    let time = 0
    delays.forEach((delay, index) => {
      time += delay
      assert.ok(Math.abs(time - (index + 1) / 12) < (format === 'gif' ? 0.005 : 0.0005))
    })
    assert.ok(Math.abs(time - 1) < 1e-9)
    if (format === 'gif') assert.ok(clears > frames.length)
  })
}

test('animation size, duration, input bounds and memory budget', () => {
  const options = { ...settings, width: 640, seconds: 6, fps: 15 }
  const landscape = animationPlan({ width: 7680, height: 4320, seconds: 300 }, options)
  assert.deepEqual(landscape, { width: 640, height: 360, frames: 90, seconds: 6 })
  const portrait = animationPlan({ width: 1080, height: 1920, seconds: 300 }, options)
  assert.deepEqual(portrait, { width: 360, height: 640, frames: 90, seconds: 6 })
  const square = animationPlan({ width: 1080, height: 1080, seconds: 300 }, options)
  assert.ok(square.width * square.height * square.frames <= 24_000_000)
  for (const change of [{ fps: 0 }, { seconds: 7 }, { start: 3 }, { width: NaN }, { fps: Infinity }])
    assert.throws(() => animationPlan(source, { ...settings, ...change }))
})

test('GIF palettes adapt to smooth gradients with more than 256 distinct colours', async () => {
  const width = 64
  const height = 64
  const read = async (time) => {
    const pixels = new Uint8ClampedArray(width * height * 4)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        pixels.set([x * 4, y * 4, Math.floor(time * 800), 255], (y * width + x) * 4)
      }
    }
    return pixels
  }
  const { file } = await encodeAnimation(
    { width, height, seconds: 0.2 },
    { ...settings, start: 0 },
    read,
    new AbortController().signal,
    () => {},
  )
  const { frames } = readGIF(Buffer.from(await file.arrayBuffer()), width, height)
  assert.equal(frames.length, 2)
  for (const [index, frame] of frames.entries()) {
    const expected = (await read(index / 10)).filter((_, i) => i % 4 !== 3)
    const error = frame.reduce((sum, value, i) => sum + Math.abs(value - expected[i]), 0)
    assert.ok(error / frame.length < 4)
  }
})

test('aborting prevents further frame reads and bad buffers fail before encoding', async () => {
  const controller = new AbortController()
  let requests = 0
  await assert.rejects(
    encodeAnimation(
      source,
      settings,
      async (_, w, h) => {
        requests++
        return new Uint8ClampedArray(w * h * 4)
      },
      controller.signal,
      (done) => {
        if (done === 2) controller.abort()
      },
    ),
    { name: 'AbortError' },
  )
  assert.equal(requests, 2)
  await assert.rejects(
    encodeAnimation(
      source,
      settings,
      async () => new Uint8ClampedArray(),
      new AbortController().signal,
      () => {},
    ),
    /whole video frame/,
  )
})

test('the final offered start leaves at least 40 ms at every decisecond boundary', () => {
  for (let n = 1; n < 100; n++) {
    const start = n / 10
    const clip = { width: 320, height: 180, seconds: start + 0.04 }
    const options = { format: 'gif', width: 320, seconds: 1, fps: 15, start }
    assert.equal(latestLoopStart(clip.seconds), start)
    assert.equal(animationPlan(clip, options).seconds, 0.04)
    clip.seconds -= 0.001
    assert.equal(latestLoopStart(clip.seconds), (n - 1) / 10)
    assert.throws(() => animationPlan(clip, options))
  }
})
