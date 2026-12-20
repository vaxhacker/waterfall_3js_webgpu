import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/sim/field-monitor.ts'],
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const { createFieldMonitor } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('Field reports the noise substitute without inventing a recording position', () => {
  const monitor = createFieldMonitor({ currentTime: 0 })
  assert.deepEqual(monitor.read(), { state: 'loading' })
  monitor.loaded(undefined)
  assert.deepEqual(monitor.read(), { state: 'fallback' })
})

test('Field analyses each clip on demand, skips the folded head and follows each cue clock', () => {
  const ctx = { currentTime: 1 }
  const a = createFieldMonitor(ctx)
  const b = createFieldMonitor(ctx)
  const tracks = [[1, -1, 0.5, 0, -0.5, -0.25], [-1, 1, -0.5, 0.75, 0.25, 0]]
  let reads = 0
  const clip = {
    start: 0.5,
    buffer: {
      numberOfChannels: 2, sampleRate: 4, length: 6, duration: 1.5,
      getChannelData(c) { reads++; return tracks[c] },
    },
  }
  a.loaded(clip)
  ctx.currentTime = 2.75
  b.loaded(clip)
  assert.equal(reads, 0)
  const first = a.read()
  assert.deepEqual([...first.peaks], [-0.5, 0.5, 0, 0.75, -0.5, 0.25, -0.25, 0])
  assert.equal(first.duration, 1)
  assert.equal(first.position, 0.75)
  assert.equal(b.read().position, 0)
  assert.equal(first.peaks, b.read().peaks)
  ctx.currentTime = 19.25
  assert.equal(a.read().position, 0.25)
  assert.equal(b.read().position, 0.5)
  assert.equal(reads, 2)
})
