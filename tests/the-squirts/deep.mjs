// The deep test: exact readings and every sound we have through each device.
//   node tests/the-squirts/deep.mjs --out .cache/deep-devices [--only limiter] [--rate 48000] [--jobs 3]
// --music plays the devices as WaterfallMusic does, not as WaterfallSim.
// --flips runs only the rapid switching between sounds, --tour only the tour,
// --tones only the exact readings.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { bendNames } from './bends.mjs'
import { hear, read, signals } from './exact.mjs'
import { findings } from './findings.mjs'
import { flip, flipping, pairing } from './flips.mjs'
import { delay, gear, play } from './gear.mjs'
import { everySound, layout, ride, sum } from './tour.mjs'

// This file by name. `import.meta.filename` needs Node 20.11, we support 20.0.
const self = fileURLToPath(import.meta.url)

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
// Everything that gets played. With --flips, --tour or --tones the rest stays empty.
function stimuli(rate, { flips, tour, tones }) {
  const all = !flips && !tour && !tones,
    // The tones need no recordings, and so no ffmpeg.
    every = all || flips || tour ? everySound(rate) : []
  return {
    tones: all || tones ? shareAll(signals(rate)) : {},
    sounds: all ? every.map(({ name, family, x }) => ({ name, family, x: share(x) })) : [],
    // The track is already in shared memory. See layout().
    track: all || tour ? layout(every, rate) : null,
    patterns: all || flips ? switching(rate, every) : null,
  }
}
function switching(rate, every) {
  // Real recordings and music flip. Test signals do not.
  const music = every.filter(s => s.family !== 'test').map(s => s.x),
    flipped = flipping(rate, 1973, music),
    paired = pairing(rate)
  return {
    flipped: { ...flipped, x: share(flipped.x), still: share(flipped.still) },
    paired: { ...paired, x: share(paired.x) },
  }
}

// Never empty, whatever a device throws. An empty message would look like no error.
const told = error => String(error?.message || error || '') || 'an error without a message'
export function examine(device, rate, { tones, sounds: heard, patterns, track }) {
  const late = delay(device.make, rate),
    exact = {},
    sounds = []
  for (const [name, x] of Object.entries(tones)) exact[name] = read(name, x, play(device.make(rate), x, late), rate)
  for (const { name: sound, family, x } of heard) {
    try {
      sounds.push({ sound, family, ...hear(x, play(device.make(rate), x, late)) })
    } catch (error) {
      sounds.push({ sound, family, error: told(error) })
    }
  }
  let flips, tour, stops
  try {
    if (patterns) flips = flip(x => play(device.make(rate), x, late), patterns)
  } catch (error) {
    flips = { error: told(error) }
  }
  try {
    if (track) {
      const result = ride(device.make, rate, track, late)
      stops = result.stops
      tour = sum(result)
    }
  } catch (error) {
    tour = { error: told(error) }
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
    tour,
    // Every stop of the tour. The runner moves these to their own file.
    stops,
    findings: findings(device, exact, sounds, flips, tour, rate),
  }
}

// Worker: build the devices once, then take one id at a time until told to stop.
if (!isMainThread && workerData?.squirts) {
  const { rate, stimuli, music } = workerData,
    devices = new Map((await gear({ music })).map(d => [d.id, d]))
  parentPort.on('message', id => {
    if (!id) return parentPort.close()
    try {
      parentPort.postMessage(examine(devices.get(id), rate, stimuli))
    } catch (error) {
      parentPort.postMessage({ id, failure: told(error) })
    }
  })
  parentPort.postMessage({ ready: true })
} else if (process.argv[1] === self) {
  const { values } = parseArgs({
    options: {
      out: { type: 'string' },
      only: { type: 'string', default: '' },
      rate: { type: 'string', default: '48000' },
      jobs: { type: 'string', default: '3' },
      music: { type: 'boolean', default: false },
      flips: { type: 'boolean', default: false },
      tour: { type: 'boolean', default: false },
      tones: { type: 'boolean', default: false },
    },
  })
  const rate = Number(values.rate),
    jobs = Number(values.jobs)
  if (!values.out || existsSync(values.out)) throw Error('Give --out a folder that does not exist yet')
  // Below 44.1 kHz a spectrum takes longer than one step of the level ladder.
  if (!(rate >= 44100 && rate <= 192000) || !(jobs >= 1)) throw Error('Bad rate or number of jobs')
  const queue = (await gear()).filter(d => d.id.startsWith(values.only)).map(d => d.id),
    order = [...queue],
    done = new Map()
  if (!queue.length) throw Error(`No device starts with ${values.only}`)
  const shared = { squirts: true, rate, music: values.music, stimuli: stimuli(rate, values) }
  // A worker asks for its next device as soon as it finishes one, so a slow device
  // does not hold up the rest. Results keep the original order whatever finishes first.
  await Promise.all(
    Array.from(
      { length: Math.min(jobs, queue.length) },
      () =>
        new Promise((resolve, reject) => {
          const worker = new Worker(self, { workerData: shared })
          worker.on('error', reject)
          worker.on('exit', resolve)
          worker.on('message', result => {
            if (result.id) {
              done.set(result.id, result)
              // A full run takes a while, so show that it moves.
              console.error(`${done.size}/${order.length} ${result.id}`)
            }
            worker.postMessage(queue.shift() ?? null)
          })
        }),
    ),
  )
  // A device without a result took its worker down. Say so instead of dropping it.
  const results = order.map(id => done.get(id) ?? { id, failure: 'the worker stopped' })
  const failed = results.filter(r => r.failure),
    found = results.flatMap(r => r.findings ?? []),
    // A sound, the flipping or the tour can also fail and leave the rest intact.
    broken = found.filter(f => f.kind === 'failed')
  mkdirSync(values.out, { recursive: true })
  // One row per device and sound, one column per bend: the gain in dB.
  if (shared.stimuli.track) {
    const rows = [['device', 'sound', ...bendNames].join('\t')]
    for (const { id, stops } of results.filter(r => r.stops))
      for (let i = 0; i < stops.length; i += bendNames.length)
        rows.push(
          [id, stops[i].sound, ...stops.slice(i, i + bendNames.length).map(s => s.gain?.toFixed(1) ?? '')].join('\t'),
        )
    writeFileSync(join(values.out, 'tour.tsv'), rows.join('\n') + '\n')
  }
  for (const r of results) delete r.stops
  writeFileSync(join(values.out, 'devices.jsonl'), results.map(r => JSON.stringify(r)).join('\n') + '\n')
  writeFileSync(
    join(values.out, 'findings.txt'),
    found.map(f => `${f.id}\t${f.name}\t${f.kind}\t${f.text}`).join('\n') + '\n',
  )
  for (const f of found) console.log(`${f.id.padEnd(12)} ${f.name}: ${f.text}`)
  for (const r of failed) console.error(`${r.id} did not run: ${r.failure}`)
  console.log(
    `${results.length - failed.length} devices, ${[values.flips && 'flips only', values.tour && 'tour only', values.tones && 'tones only'].filter(Boolean).join(' and ') || `${shared.stimuli.sounds.length} sounds each`}, ${found.length} findings, ${failed.length + broken.length} failures`,
  )
  if (failed.length || broken.length) process.exitCode = 1
}
