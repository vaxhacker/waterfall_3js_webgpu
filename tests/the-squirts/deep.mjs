// The deep test: exact readings and the whole sound bank through each device.
//   node tests/the-squirts/deep.mjs --out .cache/deep-devices [--only limiter] [--rate 48000] [--jobs 3]
// --flips runs only the rapid switching between sounds.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { hear, read, signals } from './exact.mjs'
import { findings } from './findings.mjs'
import { flip, flipping, pairing } from './flips.mjs'
import { delay, gear, play } from './gear.mjs'
import { bank, names, render } from './sounds.mjs'

// Sounds are made once, in memory that every worker reads.
const share = x => {
  const copy = side => {
    const shared = new Float32Array(new SharedArrayBuffer(side.byteLength))
    shared.set(side)
    return shared
  }
  return { l: copy(x.l), r: copy(x.r), stop: x.stop }
}
const shareAll = set => Object.fromEntries(Object.entries(set).map(([name, x]) => [name, share(x)]))
// Everything that gets played. With --flips the tones and single sounds stay empty.
function stimuli(rate, flipsOnly) {
  const flipped = flipping(rate),
    paired = pairing(rate)
  return {
    tones: flipsOnly ? {} : shareAll(signals(rate)),
    sounds: flipsOnly ? {} : shareAll(Object.fromEntries(names.map(name => [name, render(name, { rate })]))),
    patterns: {
      flipped: { ...flipped, x: share(flipped.x), still: share(flipped.still) },
      paired: { ...paired, x: share(paired.x) },
    },
  }
}

export function examine(device, rate, { tones, sounds: heard, patterns }) {
  const late = delay(device.make, rate),
    exact = {},
    sounds = []
  for (const [name, x] of Object.entries(tones)) exact[name] = read(name, x, play(device.make(rate), x, late), rate)
  for (const [sound, x] of Object.entries(heard)) {
    try {
      sounds.push({ sound, family: bank[sound].family, ...hear(x, play(device.make(rate), x, late)) })
    } catch (error) {
      sounds.push({ sound, family: bank[sound].family, error: error.message })
    }
  }
  let flips
  try {
    flips = flip(x => play(device.make(rate), x, late), patterns)
  } catch (error) {
    flips = { error: error.message }
  }
  return {
    id: device.id,
    name: device.name,
    family: device.family,
    rate,
    late,
    exact,
    sounds,
    flips,
    findings: findings(device, exact, sounds, flips),
  }
}

// Worker: build the devices once, then take one id at a time until told to stop.
if (!isMainThread && workerData?.squirts) {
  const { rate, stimuli } = workerData,
    devices = new Map((await gear()).map(d => [d.id, d]))
  parentPort.on('message', id => {
    if (!id) return parentPort.close()
    try {
      parentPort.postMessage(examine(devices.get(id), rate, stimuli))
    } catch (error) {
      parentPort.postMessage({ id, failure: error.message })
    }
  })
  parentPort.postMessage({ ready: true })
} else if (process.argv[1] === import.meta.filename) {
  const { values } = parseArgs({
    options: {
      out: { type: 'string' },
      only: { type: 'string', default: '' },
      rate: { type: 'string', default: '48000' },
      jobs: { type: 'string', default: '3' },
      flips: { type: 'boolean', default: false },
    },
  })
  const rate = Number(values.rate),
    jobs = Number(values.jobs)
  if (!values.out || existsSync(values.out)) throw Error('Give --out a folder that does not exist yet')
  if (!(rate >= 32000 && rate <= 192000) || !(jobs >= 1)) throw Error('Bad rate or number of jobs')
  const queue = (await gear()).filter(d => d.id.startsWith(values.only)).map(d => d.id),
    order = [...queue],
    done = new Map()
  if (!queue.length) throw Error(`No device starts with ${values.only}`)
  const shared = { squirts: true, rate, stimuli: stimuli(rate, values.flips) }
  // A worker asks for its next device as soon as it finishes one, so a slow device
  // does not hold up the rest. Results keep the original order whatever finishes first.
  await Promise.all(
    Array.from(
      { length: Math.min(jobs, queue.length) },
      () =>
        new Promise((resolve, reject) => {
          const worker = new Worker(import.meta.filename, { workerData: shared })
          worker.on('error', reject)
          worker.on('exit', resolve)
          worker.on('message', result => {
            if (result.id) done.set(result.id, result)
            worker.postMessage(queue.shift() ?? null)
          })
        }),
    ),
  )
  // A device without a result took its worker down. Say so instead of dropping it.
  const results = order.map(id => done.get(id) ?? { id, failure: 'the worker stopped' })
  const failed = results.filter(r => r.failure),
    found = results.flatMap(r => r.findings ?? [])
  mkdirSync(values.out, { recursive: true })
  writeFileSync(join(values.out, 'devices.jsonl'), results.map(r => JSON.stringify(r)).join('\n') + '\n')
  writeFileSync(
    join(values.out, 'findings.txt'),
    found.map(f => `${f.id}\t${f.name}\t${f.kind}\t${f.text}`).join('\n') + '\n',
  )
  for (const f of found) console.log(`${f.id.padEnd(12)} ${f.name}: ${f.text}`)
  for (const r of failed) console.error(`${r.id} did not run: ${r.failure}`)
  console.log(
    `${results.length - failed.length} devices, ${values.flips ? 'flips only' : `${names.length} sounds each`}, ${found.length} findings, ${failed.length} failures`,
  )
  if (failed.length) process.exitCode = 1
}
