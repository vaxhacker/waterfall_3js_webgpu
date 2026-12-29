import './vintage-room.test.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/audio/reverb-processor.ts'],
  bundle: true, minify: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const slice = 64, head = 2 * slice
let seed = 7
const noise = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 2 ** 31 - 1
}
const ears = (length, value) => [0, 1].map(() => Float32Array.from({ length }, value))

/** Everything a room adds after its head, one sample at a time. */
function direct([left, right], [roomL, roomR]) {
  return [[left, roomL], [right, roomR]].map(([sound, room]) => sound.map((_, t) => {
    let sum = 0
    for (let i = head; i < room.length && i <= t; i++) sum += room[i] * sound[t - i]
    return sum
  }))
}
function player(room) {
  const slices = Math.ceil((room[0].length - head) / slice), width = 4 * (slice + 1)
  const transform = m.fourier(2 * slice), spectra = new Float32Array(slices * width)
  for (let i = 0; i < slices; i++) {
    const [re, im] = room.map(ear => {
      const part = new Float64Array(2 * slice)
      part.set(ear.subarray(head + i * slice, head + (i + 1) * slice))
      return part
    })
    transform(re, im)
    m.separate(re, im, spectra, i * width, 1 / (2 * slice))
  }
  const dsp = m.roomKernel(slices, slice, transform, m.separate)
  dsp.load(spectra)
  return dsp
}
function play(dsp, sound, sizes) {
  const out = ears(sound[0].length, () => 0)
  for (let at = 0, i = 0; at < sound[0].length; i++) {
    const end = Math.min(sound[0].length, at + sizes[i % sizes.length])
    dsp.process(...sound.map(ear => ear.subarray(at, end)), ...out.map(ear => ear.subarray(at, end)))
    at = end
  }
  return out
}
const worst = (a, b) => Math.max(...a.map((ear, c) => ear.reduce((most, v, i) => Math.max(most, Math.abs(v - b[c][i])), 0)))

test('the tail of a room matches plain convolution for any block size, with silence in between', () => {
  // The last slice is only partly full.
  const room = ears(head + 7 * slice + 19, (_, i) => noise() * Math.exp(-i / 300))
  const sound = ears(6000, (_, i) => (i > 1500 && i < 3700 ? 0 : noise()))
  const expected = direct(sound, room)
  assert.ok(expected[0].some(v => Math.abs(v) > 0.5))
  for (const sizes of [[slice / 2], [slice], [7, 1, 200, 31]])
    assert.ok(worst(play(player(room), sound, sizes), expected) < 1e-5, `${sizes}`)
})

test('a bad sample does not stay in the room, and a silent room is exactly silent', () => {
  const room = ears(head + 5 * slice, () => noise() * 0.1), dsp = player(room)
  const sound = ears(4000, noise)
  sound[0][300] = NaN
  sound[1][700] = Infinity
  const [left, right] = play(dsp, sound, [32])
  assert.ok([...left, ...right].every(Number.isFinite))
  // Later sound comes out as if nothing had happened.
  const clean = sound.map(ear => ear.map(v => (Number.isFinite(v) ? v : 0)))
  const expected = direct(clean, room)
  assert.ok(worst([left.subarray(1600), right.subarray(1600)], expected.map(ear => ear.subarray(1600))) < 1e-5)
  const quiet = play(dsp, ears(2000, () => 0), [32])
  assert.ok(quiet.every(ear => ear.subarray(1000).every(v => v === 0)))
})

function worklet(slices) {
  let made
  const port = { posted: [], postMessage(data) { this.posted.push(data) } }
  const scope = { AudioWorkletProcessor: class { port = port }, registerProcessor(name, type) { made = { name, type } } }
  new Function(...Object.keys(scope), m.roomSource())(...Object.values(scope))
  assert.equal(made.name, m.roomName)
  return { port, node: new made.type({ processorOptions: { slices } }) }
}

test('the source of the audio module stands on its own', () => {
  const { port, node } = worklet(3)
  port.onmessage({ data: new Float32Array(3 * 4 * (m.roomSlice + 1)) })
  assert.deepEqual(port.posted, ['loaded'])
  const out = [new Float32Array(128).fill(1), new Float32Array(128).fill(1)]
  assert.equal(node.process([[]], [out]), true)
  assert.ok(out.every(ear => ear.every(v => v === 0)))
  port.onmessage({ data: 'close' })
  assert.equal(node.process([[]], [out]), false)
})

test('the packaged room places a mono tap at the start of the tail with a distinct gain in each ear', () => {
  const { port, node } = worklet(1)
  // An impulse at the start of a slice has the same real gain in every
  // frequency bin. Include the inverse transform scale in the response.
  const response = new Float32Array(4 * (m.roomSlice + 1))
  for (let i = 0; i < response.length; i += 4) {
    response[i] = 0.5 / (2 * m.roomSlice)
    response[i + 2] = -0.25 / (2 * m.roomSlice)
  }
  port.onmessage({ data: response })
  const tap = new Float32Array(128)
  tap[17] = 1
  const out = ears(m.roomHead + tap.length, () => 0)
  for (let at = 0; at < out[0].length; at += tap.length) {
    const block = out.map(ear => ear.subarray(at, at + tap.length))
    assert.equal(node.process([at ? [] : [tap]], [block]), true)
  }
  const expected = ears(out[0].length, () => 0)
  expected[0][m.roomHead + 17] = 0.5
  expected[1][m.roomHead + 17] = -0.25
  assert.ok(worst(out, expected) < 1e-6)
})
