import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
      export { recording, unpack } from '@waterfallmusic/sdk/devices/tape'
      export { rackTakes } from '@waterfallmusic/sdk/devices/recordings'
      export { breakTakes, heldTakes, loopTakes, padTakes } from '@waterfallmusic/sdk/devices/pad-recordings'
    `,
  },
  bundle: true, minify: true, write: false, format: 'iife', globalName: 'tape',
})
const load = new Function('WebAssembly', outputFiles[0].text + '\nreturn tape')
const plain = load(undefined)

// Observe actual calls so an initialization failure cannot make the comparison
// pass by testing the JS fallback twice. Tests never change process globals.
function probe(trap = false) {
  let ready, calls = 0
  const tape = load({
    Memory: WebAssembly.Memory,
    compile: bytes => (ready = WebAssembly.compile(bytes)),
    Instance: class {
      constructor(module) {
        const { memory, decode } = new WebAssembly.Instance(module).exports
        this.exports = {
          memory,
          decode(dest, count) {
            calls++
            const end = decode(dest, count)
            if (trap) {
              new Uint8Array(memory.buffer).fill(255)
              throw new WebAssembly.RuntimeError('lost decoder')
            }
            return end
          },
        }
      }
    },
  })
  return { tape, ready, calls: () => calls }
}

// Independent bit-at-a-time reference for the packer's predictor and Rice codes.
function reference(data) {
  const bytes = Buffer.from(data, 'base64')
  const samples = new Float32Array(bytes.readUInt32BE())
  let at = 32
  function get(n) {
    let value = 0
    while (n--) value = 2 * value + ((bytes[at >> 3] >> (7 - (at++ & 7))) & 1)
    return value
  }
  let a = 0, b = 0, c = 0
  for (let i = 0; i < samples.length; i += 256) {
    const order = get(2), low = get(4)
    for (let j = i; j < Math.min(samples.length, i + 256); j++) {
      let high = 0
      while (high < 24 && get(1)) high++
      const code = high === 24 ? get(20) : high * 2 ** low + get(low)
      const predicted = order === 0 ? 0 : order === 1 ? a : order === 2 ? 2 * a - b : 3 * a - 3 * b + c
      c = b
      b = a
      a = predicted + (code & 1 ? -(code + 1) / 2 : code / 2)
      samples[j] = a / 32768
    }
  }
  return samples
}

test('the word and Wasm readers reproduce every embedded take, including breaks and loops', async () => {
  const fast = probe()
  await fast.ready
  const all = [plain.rackTakes, plain.heldTakes, plain.padTakes, plain.breakTakes, plain.loopTakes].flat()
  assert.ok(all.length >= 264)
  for (const [index, data] of all.entries()) {
    const expected = reference(data)
    for (const engine of [plain, fast.tape]) {
      const take = engine.unpack(String(index), data)
      assert.deepEqual(take.left, expected, 'take ' + index)
      assert.equal(take.left, take.right)
      assert.equal(take.rate, 32000)
      assert.equal(take.id, String(index))
      assert.ok(Object.isFrozen(take))
    }
  }
  assert.equal(fast.calls(), all.length)
})

test('a pending or refused compile never delays a take or changes the cached pad', async () => {
  const fast = probe()
  const first = fast.tape.recording(1)
  const saved = first.left.slice()
  assert.equal(fast.calls(), 0)
  await fast.ready
  assert.equal(fast.tape.recording(1), first)
  const second = fast.tape.recording(2)
  const other = fast.tape.recording(3)
  assert.equal(fast.calls(), 2)
  assert.equal(fast.tape.recording(2), second)
  assert.notEqual(second.left.buffer, other.left.buffer)
  assert.deepEqual(second, plain.recording(2))
  assert.deepEqual(first.left, saved)
  const refused = load({ compile: async () => { throw Error('blocked by CSP') } })
  await Promise.resolve()
  assert.deepEqual(refused.recording(1), first)
})

test('a trap discards partial output, retries from the original take and retires the instance', async () => {
  const failed = probe(true)
  await failed.ready
  for (const index of [2, 4, 7]) assert.deepEqual(failed.tape.recording(index), plain.recording(index))
  assert.equal(failed.calls(), 1)
})

function pack(count, bits) {
  const data = Buffer.alloc(4 + Math.ceil(bits.length / 8))
  data.writeUInt32BE(count)
  for (let i = 0; i < bits.length; i++) data[4 + (i >> 3)] |= Number(bits[i]) << (7 - (i & 7))
  return data.toString('base64')
}

const escaped = value => '1'.repeat(24) + value.toString(2).padStart(20, '0')
test('both decoders reject malformed sizes, codes, truncation and padding without poisoning later calls', async () => {
  const fast = probe()
  await fast.ready
  const broken = [
    '', 'not!base64', 'A'.repeat(350000), pack(0, '0000000'),
    pack(0xffffffff, '0000000'), pack(98305, '0'.repeat(101000)),
    pack(3, '0000000'), pack(1, '000000' + '1'.repeat(24)),
    pack(1, '000000' + escaped(65536)), pack(1, '000000' + escaped(65537)),
    pack(1, '00000001'), pack(1, '0000000000000000'),
    Buffer.from(plain.heldTakes[0], 'base64').subarray(0, -1).toString('base64'),
  ]
  const extremes = pack(2, '000000' + escaped(65535) + escaped(65534))
  const max = pack(98304, '0'.repeat(98304 + 6 * 384))
  for (const engine of [plain, fast.tape]) {
    for (const data of broken) assert.throws(() => engine.unpack('bad', data), /Invalid packed recording/)
    const before = fast.calls()
    assert.deepEqual(engine.unpack('extremes', extremes).left, Float32Array.of(-1, 32767 / 32768))
    assert.deepEqual(engine.unpack('silence', max).left, new Float32Array(98304))
    if (engine === fast.tape) assert.equal(fast.calls(), before + 2, 'bad data did not disable the decoder')
  }
})
