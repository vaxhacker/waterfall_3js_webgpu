import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/sim/replay.ts'],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  write: false,
})
const { ReplayBuffer, replaySeconds } = await import(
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
