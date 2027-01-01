import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('packages/waterfall-core/music'),
    contents: `
      export { onAudioKernelFailure } from '@waterfallsim/sdk/audio/kernel'
      export { recording, unpack } from '@waterfallmusic/sdk/devices/tape'
      export { rackTakes } from '@waterfallmusic/sdk/devices/recordings'
      export { breakTakes, heldTakes, loopTakes, padTakes } from '@waterfallmusic/sdk/devices/pad-recordings'
    `,
  },
  bundle: true, minify: true, write: false, format: 'iife', globalName: 'tape',
})
const load = new Function('WebAssembly', outputFiles[0].text + '\nreturn tape')

// Observe actual calls in an isolated bundle, including the very first take.
function probe(trap = false) {
  let calls = 0
  const tape = load({
    Memory: WebAssembly.Memory,
    Module: WebAssembly.Module,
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
  return { tape, calls: () => calls }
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

test('the Wasm reader reproduces every embedded take, including breaks and loops', () => {
  const fast = probe()
  const { rackTakes, heldTakes, padTakes, breakTakes, loopTakes } = fast.tape
  const all = [rackTakes, heldTakes, padTakes, breakTakes, loopTakes].flat()
  assert.ok(all.length >= 264)
  for (const [index, data] of all.entries()) {
    const take = fast.tape.unpack(String(index), data)
    assert.deepEqual(take.left, reference(data), 'take ' + index)
    assert.equal(take.left, take.right)
    assert.equal(take.rate, 32000)
    assert.equal(take.id, String(index))
    assert.ok(Object.isFrozen(take))
  }
  assert.equal(fast.calls(), all.length)
})

test('the first take runs in Wasm and each pad owns its cached audio', () => {
  const fast = probe()
  const first = fast.tape.recording(1)
  const saved = first.left.slice()
  assert.equal(fast.calls(), 1)
  assert.equal(fast.tape.recording(1), first)
  const second = fast.tape.recording(2)
  const other = fast.tape.recording(3)
  assert.equal(fast.calls(), 3)
  assert.equal(fast.tape.recording(2), second)
  assert.notEqual(second.left.buffer, other.left.buffer)
  assert.deepEqual(second.left, reference(fast.tape.rackTakes[1]))
  assert.deepEqual(first.left, saved)
})

test('missing, refused or malformed Wasm cannot publish a JS recording', () => {
  const blocked = Error('blocked by CSP')
  for (const backend of [
    undefined,
    { Module: class { constructor() { throw blocked } } },
    { Module: WebAssembly.Module, Memory: WebAssembly.Memory, Instance: class { exports = {} } },
  ]) {
    const tape = load(backend)
    const reports = []
    tape.onAudioKernelFailure(error => reports.push(error))
    let failure
    assert.throws(() => tape.recording(1), error => {
      failure = error
      return /Recording decoder · WebAssembly (compilation|setup) failed/.test(error.message) && !!error.cause
    })
    assert.throws(() => tape.recording(1), error => error === failure)
    assert.equal(reports.length, 1)
    assert.equal(reports[0], failure)
  }
})

test('a trap discards partial PCM and retires the decoder without replay', () => {
  const failed = probe(true)
  for (const index of [2, 2, 7]) {
    assert.throws(() => failed.tape.recording(index), error =>
      /Recording decoder · WebAssembly decode failed/.test(error.message) && error.cause instanceof WebAssembly.RuntimeError)
  }
  assert.equal(failed.calls(), 1)
})

function pack(count, bits) {
  const data = Buffer.alloc(4 + Math.ceil(bits.length / 8))
  data.writeUInt32BE(count)
  for (let i = 0; i < bits.length; i++) data[4 + (i >> 3)] |= Number(bits[i]) << (7 - (i & 7))
  return data.toString('base64')
}

const escaped = value => '1'.repeat(24) + value.toString(2).padStart(20, '0')
test('malformed sizes, codes, truncation and padding cannot poison later calls', () => {
  const fast = probe()
  const broken = [
    '', 'not!base64', 'A'.repeat(350000), pack(0, '0000000'),
    pack(0xffffffff, '0000000'), pack(98305, '0'.repeat(101000)),
    pack(3, '0000000'), pack(1, '000000' + '1'.repeat(24)),
    pack(1, '000000' + escaped(65536)), pack(1, '000000' + escaped(65537)),
    pack(1, '00000001'), pack(1, '0000000000000000'),
    Buffer.from(fast.tape.heldTakes[0], 'base64').subarray(0, -1).toString('base64'),
  ]
  const extremes = pack(2, '000000' + escaped(65535) + escaped(65534))
  const max = pack(98304, '0'.repeat(98304 + 6 * 384))
  for (const data of broken) assert.throws(() => fast.tape.unpack('bad', data), /Invalid packed recording/)
  const before = fast.calls()
  assert.deepEqual(fast.tape.unpack('extremes', extremes).left, Float32Array.of(-1, 32767 / 32768))
  assert.deepEqual(fast.tape.unpack('silence', max).left, new Float32Array(98304))
  assert.equal(fast.calls(), before + 2, 'bad data did not disable the decoder')
})
