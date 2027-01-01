// Run this same file by absolute path from each checkout with Node 24.
// It exercises the public MIDI decoder, planner and materialized edges,
// so a costly trip through the Wasm boundary counts against the result.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const { bundle } = await import(pathToFileURL(resolve('tests/transport/sound-desk.mjs')))
const { gateEnvelope } = await bundle("export { gateEnvelope } from '@waterfallmusic/sdk/gates'")

function sample(n) {
  const events = []
  for (let i = 0; i < n; i++) {
    const seconds = i / 64, key = 48 + i % 24
    events.push({ seconds, bytes: [144, key, 1 + (i * 43) % 127], voice: i })
    events.push({ seconds: seconds + (1 + (i * 7) % 11) / 64, bytes: [128, key, 0], voice: i })
    if (i % 32 === 0) events.push({ seconds, bytes: [176, 11, 1 + (i * 13) % 127] })
  }
  return events.sort((a, b) => a.seconds - b.seconds)
}

const round = n => Math.round(n * 1000) / 1000
const wall = () => Number(process.hrtime.bigint()) / 1e6
const cpu = () => {
  const { user, system } = process.threadCpuUsage()
  return (user + system) / 1000
}

for (const notes of [16, 256, 1024, 8192]) {
  const midi = sample(notes)
  const run = () => gateEnvelope(1, midi)
  const start = wall()
  const reference = run()
  const firstMs = round(wall() - start)
  const repeats = Math.max(1, Math.floor(32768 / notes))
  // Separate the first call, JIT warm-up and measurement. A batch of
  // small envelopes amortizes clock reads over 32768 notes. Some VMs
  // account for thread time in 4 ms increments. Retain wall times and
  // the total CPU cost for all batches to resolve short calls.
  for (let i = 0; i < 4 * repeats + 8; i++) run()
  const times = []
  let last
  const startCPU = cpu()
  for (let i = 0; i < 41; i++) {
    const began = wall()
    for (let j = 0; j < repeats; j++) last = run()
    times.push((wall() - began) / repeats)
  }
  const meanCpuMs = round((cpu() - startCPU) / (41 * repeats))
  assert.deepEqual(last, reference)
  times.sort((a, b) => a - b)
  console.log(JSON.stringify({
    notes, edges: reference.length, repeats, firstMs,
    meanCpuMs, medianWallMs: round(times[20]), p95WallMs: round(times[38]), maxWallMs: round(times[40]),
    trace: createHash('sha256').update(JSON.stringify(reference)).digest('hex'),
  }))
}
