import assert from 'node:assert/strict'
import { basename } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/sim/audio-export.ts'], bundle: true, write: false, minify: true,
  target: 'es2022', format: 'esm', platform: 'browser',
})
const { encodeTake } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const original = [
  { left: Float32Array.of(1.125, -.5), right: Float32Array.of(.125, -1.25), at: 2 },
  // A short final worklet block can have unused samples in both arrays.
  { left: Float32Array.of(-0, NaN), right: Float32Array.of(.875, Infinity), at: 1 },
]
const raw = { format: 'float' }
const pcm = { format: 'pcm', settings: { bits: 16, curve: 'None', depth: 0, autoBlack: false } }
function encode(format, blocks = original, signal = new AbortController().signal) {
  return encodeTake(96000, blocks, format, signal, () => {})
}

test('the hosted exporter loads the encoder only for MP3 and standalone keeps it embedded', async () => {
  const { metafile, outputFiles: hosted } = await build({
    entryPoints: ['src/sim/audio-export.ts'], bundle: true, splitting: true, write: false,
    outdir: 'dist', format: 'esm', metafile: true,
  })
  const main = metafile.outputs['dist/audio-export.js']
  const encoder = main.imports.find(item => item.kind === 'dynamic-import')
  assert.ok(encoder)
  const includesLame = file => Object.keys(file.inputs).some(name => name.includes('@breezystack/lamejs/'))
  assert.equal(includesLame(main), false)
  assert.equal(includesLame(metafile.outputs[encoder.path]), true)
  assert.equal(outputFiles.length, 1)
  assert.match(outputFiles[0].text, /Mp3Encoder/)

  // Load only the main file. Its relative encoder URL cannot resolve offline.
  const entry = hosted.find(file => basename(file.path) === 'audio-export.js')
  const site = await import('data:text/javascript;base64,' + Buffer.from(entry.contents).toString('base64'))
  const save = format => site.encodeTake(96000, original, format, new AbortController().signal, () => {})
  await assert.rejects(save({ format: 'mp3', kbps: 192 }), /still available for WAV/)
  assert.equal((await save(raw)).file.type, 'audio/wav')
})

test('raw stereo WAV preserves float headroom, native rate, channel order and the exact final frame', async () => {
  const { file, summary } = await encode(raw)
  assert.equal(file.type, 'audio/wav')
  assert.match(summary, /1\.94 dBFS/)
  const bytes = Buffer.from(await file.arrayBuffer())
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.readUInt32LE(4), bytes.length - 8)
  assert.equal(bytes.toString('ascii', 8, 16), 'WAVEfmt ')
  assert.equal(bytes.readUInt32LE(16), 18)
  assert.equal(bytes.readUInt16LE(20), 3)
  assert.equal(bytes.readUInt16LE(22), 2)
  assert.equal(bytes.readUInt32LE(24), 96000)
  assert.equal(bytes.readUInt32LE(28), 768000)
  assert.equal(bytes.readUInt16LE(32), 8)
  assert.equal(bytes.readUInt16LE(34), 32)
  assert.equal(bytes.toString('ascii', 38, 42), 'fact')
  assert.equal(bytes.readUInt32LE(46), 3)
  assert.equal(bytes.toString('ascii', 50, 54), 'data')
  assert.equal(bytes.readUInt32LE(54), 24)
  assert.equal(bytes.length, 82)
  assert.deepEqual(Array.from({ length: 6 }, (_, i) => bytes.readFloatLE(58 + 4 * i)), [1.125, .125, -.5, -1.25, -0, .875])
})

test('integer conversion counts overloads without changing a subsequent raw export', async () => {
  const before = await encode(raw)
  const { file, summary } = await encode(pcm)
  assert.match(summary, /2 clipped/)
  const bytes = Buffer.from(await file.arrayBuffer())
  assert.equal(bytes.readUInt16LE(20), 1)
  assert.equal(bytes.readUInt32LE(24), 96000)
  assert.equal(bytes.readUInt16LE(34), 16)
  assert.deepEqual(Array.from({ length: 6 }, (_, i) => bytes.readInt16LE(44 + 2 * i)), [32767, 4096, -16384, -32768, 0, 28672])
  const after = await encode(raw)
  assert.deepEqual(await after.file.arrayBuffer(), await before.file.arrayBuffer())
})

test('reject empty, invalid and cancelled takes before producing a download', async () => {
  await assert.rejects(encode(raw, []), /empty/)
  await assert.rejects(encode(raw, [{ ...original[0], at: 3 }]), /Invalid capture block/)
  await assert.rejects(encode(raw, [{ ...original[1], at: 2 }]), /invalid samples/)
  for (const format of [pcm, raw, { format: 'mp3', kbps: 320 }])
    await assert.rejects(encode(format, original, AbortSignal.abort()), { name: 'AbortError' })
})
