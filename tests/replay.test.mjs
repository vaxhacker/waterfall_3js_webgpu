import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: "export * from './packages/waterfall-core/src/sim/replay'; export {ReplaySamples} from './packages/waterfall-core/src/sim/replay-audio'",
  },
  bundle: true,
  format: 'esm',
  target: 'es2022',
  write: false,
})
const { ReplayBuffer, ReplayClock, ReplaySamples, replaySeconds } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

function frame(ms, key, byteLength = 4) {
  return {
    timestamp: ms * 1000,
    type: key ? 'key' : 'delta',
    byteLength,
    copyTo(dest) {
      new DataView(dest.buffer, dest.byteOffset).setUint32(0, ms)
    },
  }
}

test('replay keeps the latest decodable window and rebases video time', async () => {
  const buffer = new ReplayBuffer()
  buffer.push(frame(0, false))
  buffer.push(frame(20, true))
  assert.equal(buffer.clip(640, 480), undefined)
  // Capture for longer than the rolling window and stop between keyframes.
  for (let i = 1; i <= 433; i++) buffer.push(frame(20 + i * 40, i % 12 === 0))
  const { file, seconds } = buffer.clip(640, 480)
  assert.ok(seconds > replaySeconds - 0.5 && seconds <= replaySeconds)
  assert.equal(file.type, 'video/webm')
  const bytes = Buffer.from(await file.arrayBuffer())
  assert.equal(bytes.readUInt32BE(0), 0x1a45dfa3)
  assert.ok(bytes.includes('V_VP8'))

  // Resolve every cue against the segment and inspect the first block in
  // each cluster. A seek must always land on an independently playable frame.
  const segment = bytes.indexOf(Buffer.from('18538067', 'hex')) + 8
  let count = 0
  for (let i = bytes.indexOf(Buffer.from('1c53bb6b', 'hex')) + 8; i < bytes.length;) {
    assert.equal(bytes[i], 0xbb)
    const next = i + 5 + (bytes.readUInt32BE(i + 1) & 0x0fffffff)
    const position = bytes.indexOf(Buffer.from('f1100000', 'hex'), i)
    const offset = bytes.readUIntBE(position + 5, next - position - 5)
    const cluster = segment + offset
    assert.equal(bytes.readUInt32BE(cluster), 0x1f43b675)
    const stampSize = bytes[cluster + 12]
    const time = bytes.readUIntBE(cluster + 13, stampSize)
    assert.equal(time, count * 480)
    const block = cluster + 13 + stampSize
    assert.equal(bytes[block], 0xa3)
    assert.equal(bytes[block + 8], 0x80)
    assert.equal(bytes.readUInt32BE(block + 9), 20 + 40 * 288 + time)
    count++
    i = next
  }
  assert.equal(count, 13)
  const cues = bytes.indexOf(Buffer.from('1c53bb6b', 'hex'))
  assert.equal(bytes.readUInt32BE(cues - 4), 20 + 433 * 40)
})

test('out-of-order timestamps, long gaps, and byte limits never leave orphan delta frames', () => {
  const buffer = new ReplayBuffer()
  buffer.push(frame(100, true))
  buffer.push(frame(70, true))
  buffer.push(frame(150, false))
  assert.equal(buffer.seconds, 0.05)
  buffer.push(frame(250, false, 13 * 1024 * 1024))
  buffer.push(frame(400, false))
  assert.equal(buffer.seconds, 0)
  buffer.push(frame(450, true))
  buffer.push(frame(460, false))
  assert.equal(buffer.seconds, 0.01)
  buffer.push(frame(15000, true))
  assert.equal(buffer.seconds, 0)
  buffer.push(frame(15250, false))
  assert.equal(buffer.seconds, 0.25)
})

test('replay clock preserves variable cadence while compressing suspended and stalled canvas gaps', () => {
  const clock = new ReplayClock()
  assert.equal(clock.frame(NaN), undefined)
  assert.equal(clock.frame(42.001), 0)
  assert.equal(clock.frame(42.001), undefined)
  assert.equal(clock.frame(41.5), undefined)
  assert.equal(clock.frame(42.017667), 16667)
  assert.equal(clock.frame(42.189), 188000)
  assert.equal(clock.frame(108.24), 1188000)
  assert.equal(clock.frame(108.26), 1208000)
})

test('a sequence of frames slower than the rolling window still produces a playable clip', () => {
  const clock = new ReplayClock()
  const buffer = new ReplayBuffer()
  for (const mediaTime of [0, 12.245541, 25.394872, 38.170079]) {
    const timestamp = clock.frame(mediaTime)
    buffer.push(frame(timestamp / 1000, true))
  }
  assert.equal(buffer.seconds, 3)
  assert.equal(buffer.clip(360, 225).seconds, 3.033)
})

test('audio follows the same shortened holds and ignores stale device data on resume', () => {
  const clock = new ReplayClock()
  assert.equal(clock.audio(12_345), undefined)
  assert.equal(clock.frame(0, 10_000), 0)
  assert.equal(clock.audio(9_999_000), undefined)
  assert.equal(clock.audio(10_020_000), 20_000)
  assert.equal(clock.frame(0.5, 10_515), 500_000)
  assert.equal(clock.audio(10_600_000), 600_000, 'presentation jitter does not move the audio clock')
  assert.equal(clock.audio(11_499_999), 1_499_999)
  assert.equal(clock.audio(11_500_000), undefined)
  assert.equal(clock.frame(59, 69_000), 1_500_000)
  assert.equal(clock.audio(68_900_000), undefined)
  assert.equal(clock.audio(69_020_000), 1_520_000)
})

test('sound from a stall lands in the held second, before or after the next picture arrives', () => {
  for (const pictureFirst of [false, true]) {
    const clock = new ReplayClock()
    clock.frame(0, 10_000)
    clock.frame(0.5, 10_500)
    const read = () => [10_510_000, 11_490_000, 11_510_000, 11_690_000].map(time => clock.audio(time))
    const early = pictureFirst || read()
    assert.equal(clock.frame(1.7, 11_700), 1_500_000)
    assert.deepEqual(pictureFirst ? read() : early, [510_000, 1_490_000, undefined, undefined])
    assert.equal(clock.audio(11_710_000), 1_510_000)
  }
})

test('bounded stereo storage preserves bursts and wraparound, zeroes dropouts and counts toward 12 MiB', () => {
  const samples = new ReplaySamples(48000)
  assert.ok(samples.bytes < 1.4e6)
  function push(ms, value) {
    samples.push(ms * 1000, {
      numberOfFrames: 480, sampleRate: 48000, numberOfChannels: 2,
      copyTo(out, { frameOffset, frameCount, planeIndex, format }) {
        assert.equal(planeIndex, 0)
        assert.equal(format, 's16')
        for (let i = 0; i < frameCount; i++) {
          out[2 * i] = value
          out[2 * i + 1] = frameOffset + i
        }
      },
    })
  }
  push(5, 1)
  push(5, 2)
  assert.deepEqual([...samples.read(15 * 48 - 1, 2)], [1, 479, 2, 0])
  push(7245, 3)
  assert.deepEqual([...samples.read(7250 * 48 - 1, 2)], [3, 239, 3, 240])
  push(7445, 4)
  assert.deepEqual([...samples.read(7260 * 48, 2)], [0, 0, 0, 0], 'no stale samples after wrap')
  assert.deepEqual([...samples.read(7455 * 48 - 1, 2)], [4, 479, 0, 0])
  const buffer = new ReplayBuffer(samples.bytes)
  buffer.push(frame(0, true, 11 * 1024 * 1024))
  buffer.push(frame(33, false))
  assert.equal(buffer.clip(320, 180), undefined)
  buffer.push(frame(100, true))
  buffer.push(frame(133, false))
  assert.equal(buffer.startUs, 100000)
  assert.equal(buffer.durationMs, 66)
})

test('extra encoder input is silent even when the ring holds sound past the last picture', () => {
  const samples = new ReplaySamples(44100)
  samples.push(0, {
    numberOfFrames: 4410, sampleRate: 44100, numberOfChannels: 2,
    copyTo(out) { out.fill(1234) },
  })
  const end = samples.read(439, 2, 960)
  assert.equal(end.length, (2 + 960) * 2)
  assert.deepEqual([...end.subarray(0, 4)], [1234, 1234, 1234, 1234])
  assert.ok(end.subarray(4).every(value => value === 0))
  assert.deepEqual([...samples.read(441, 1)], [1234, 1234])
})

function opusHead(skip) {
  const head = new Uint8Array([79, 112, 117, 115, 72, 101, 97, 100, 1, 2, 0, 0, 128, 187, 0, 0, 0, 0, 0])
  new DataView(head.buffer).setUint16(10, skip, true)
  return head
}

test('the Opus pre-skip decides which packet reaches the last picture', async () => {
  const buffer = new ReplayBuffer()
  buffer.push(frame(3500, true))
  buffer.push(frame(3521, false))
  assert.equal(buffer.durationMs, 54)
  // Adding 6 ms lands exactly at 60 ms. Another half millisecond needs a
  // fourth packet even though its timestamp exceeds the video duration.
  for (const [skip, keep, trim] of [[0, 3, 6e6], [288, 3, 0], [312, 4, 19.5e6]]) {
    const written = []
    const packets = Array.from({ length: 5 }, (_, i) => ({
      ...frame(i * 20 - 6.5, true),
      duration: i % 2 ? null : 20000,
      copyTo() { written.push(i) },
    }))
    const { file } = buffer.clip(320, 180, { head: opusHead(skip), packets })
    assert.deepEqual(written, [0, 1, 2, 3].slice(0, keep))
    const bytes = Buffer.from(await file.arrayBuffer())
    const padding = bytes.indexOf(Buffer.from('75a210000004', 'hex'))
    if (trim) {
      assert.ok(padding > 0)
      assert.equal(bytes.readInt32BE(padding + 6), trim)
    } else assert.equal(padding, -1)
  }
})

test('muxing interleaves Opus on retained video time and keeps every cluster seekable', async () => {
  const buffer = new ReplayBuffer()
  for (let i = 0; i <= 8; i++) buffer.push(frame(12340 + 40 * i, i % 4 === 0))
  const head = opusHead(312)
  const packets = Array.from({ length: 18 }, (_, i) => ({ ...frame(i * 20, true), duration: 20000 }))
  const { file } = buffer.clip(320, 180, { head, packets })
  const bytes = Buffer.from(await file.arrayBuffer())
  assert.ok(bytes.includes('A_OPUS') && bytes.includes('OpusHead'))
  const segment = bytes.indexOf(Buffer.from('18538067', 'hex')) + 8
  const cues = bytes.indexOf(Buffer.from('1c53bb6b', 'hex'))
  let blocks = 0, audio = 0, clusters = 0, last = -1
  for (let i = bytes.indexOf(Buffer.from('1f43b675', 'hex')); i < cues;) {
    assert.equal(bytes.readUInt32BE(i), 0x1f43b675)
    const end = i + 8 + (bytes.readUInt32BE(i + 4) & 0xfffffff)
    const base = bytes.readUIntBE(i + 13, bytes[i + 12])
    assert.equal(base, clusters++ * 160)
    const offset = i - segment
    const cue = Buffer.from([0xf1, 0x10, 0, 0, ...(offset < 256 ? [1, offset] : [2, offset >> 8, offset & 255])])
    assert.ok(bytes.indexOf(cue, cues) >= cues)
    const first = i + 13 + bytes[i + 12]
    for (let j = first; j < end;) {
      const block = bytes[j] === 0xa0 ? j + 5 : j
      const track = bytes[block + 5]
      const time = base + bytes.readInt16BE(block + 6)
      assert.ok(time >= last)
      last = time
      if (j === first) {
        assert.equal(track, 0x81)
        assert.equal(bytes[block + 8], 0x80)
      }
      if (track === 0x82) {
        assert.equal(time, audio++ * 20)
        assert.equal(bytes.readUInt32BE(block + 9), time)
      } else assert.equal(bytes.readUInt32BE(block + 9), time + 12340)
      blocks++
      j += 5 + (bytes.readUInt32BE(j + 1) & 0xfffffff)
    }
    i = end
  }
  assert.equal(audio, 18)
  assert.equal(blocks, 27)
  assert.equal(clusters, 3)
  assert.equal(bytes.readInt32BE(cues - 4), 500000, 'trim half a millisecond of Opus padding')
  assert.ok(!Buffer.from(await buffer.clip(320, 180).file.arrayBuffer()).includes('A_OPUS'))
})
