import assert from 'node:assert/strict'
import { resolveObjectURL } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { waveThread } from './transport/wave-worker.mjs'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { ownElements } from './midi/shared-process.mjs'

const studio = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
      export { wave, waveAsync, peakLevel } from '@waterfallmusic/sdk/wave'
      export { standard, curves, ditherPlan, prepareDither, readDither } from '@waterfallmusic/sdk/dither'
      export { zip } from '@waterfallmusic/sdk/zip'
      export { StepSequence } from '@waterfallmusic/sdk/sequence'
      export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
      export { longestGap } from '@waterfallmusic/sdk/constellation/inserts'
      export { followTail, renderSong, tailSeconds } from '@waterfallmusic/sdk/transport'
      export { MusicProject } from '@waterfallmusic/sdk/project'
      export { addStripDevice, stripDevices } from '@waterfallmusic/sdk/track-devices'
    `,
  },
  define: { WATERFALL_KIT_NAMES: JSON.stringify(['Kit A', 'Kit B', 'Kit C']) },
  plugins: [{
    name: 'studio-exports',
    setup(builder) {
      builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
    },
  }],
  loader: { '.css': 'text', '.svg': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
  bundle: true, write: false, platform: 'node', format: 'esm', banner: ownElements,
})
const { wave, waveAsync, peakLevel, standard, curves, ditherPlan, prepareDither, readDither, zip, StepSequence, generators, generatorDefaults, followTail, longestGap, renderSong, tailSeconds, MusicProject, addStripDevice, stripDevices } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const sound = (left, right = left) => ({
  length: left.length, sampleRate: 48000, numberOfChannels: 2,
  getChannelData: side => Float32Array.from(side ? right : left),
})
const bytes = async blob => Buffer.from(await blob.arrayBuffer())

test('wave writes 16 bit by default, 24 bit whole numbers and 32 bit float', async () => {
  const buffer = sound([0, 0.5, -0.5, 1], [0.25, -0.25, 1.5, -1.5])
  const short = wave(buffer, 0), file = await bytes(short.blob)
  assert.ok(short.clipped)
  assert.equal(file.length, 44 + 16)
  assert.equal(file.toString('latin1', 0, 4) + file.toString('latin1', 8, 16), 'RIFFWAVEfmt ')
  assert.deepEqual([4, 40].map(at => file.readUInt32LE(at)), [file.length - 8, 16])
  assert.deepEqual([20, 22, 32, 34].map(at => file.readUInt16LE(at)), [1, 2, 4, 16])
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => file.readInt16LE(44 + 2 * i)),
    [0, 8192, 16384, -8192, -16384, 32767, 32767, -32768])
  assert.equal((await bytes(wave(buffer, 3).blob)).length, 44 + 4, 'the lead is left out')

  for (const lead of [-1, .5, 5, Infinity, NaN])
    assert.throws(() => wave(buffer, lead), RangeError)
  assert.equal(wave(buffer, buffer.length).blob.size, 44)
  const deep = await bytes(wave(buffer, 0, { bits: 24 }).blob)
  assert.deepEqual([20, 22, 32, 34].map(at => deep.readUInt16LE(at)), [1, 2, 6, 24])
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => deep.readIntLE(44 + 3 * i, 3)),
    [0, 2097152, 4194304, -2097152, -4194304, 8388607, 8388607, -8388608])

  const real = wave(buffer, 0, { bits: 32 }), float = await bytes(real.blob)
  assert.equal(real.clipped, false, 'floating point has no ceiling')
  assert.deepEqual([20, 22, 32, 34].map(at => float.readUInt16LE(at)), [3, 2, 8, 32])
  assert.equal(float.toString('latin1', 38, 42) + float.toString('latin1', 50, 54), 'factdata')
  assert.equal(float.readUInt32LE(46), 4)
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => float.readFloatLE(58 + 4 * i)),
    [0, 0.25, 0.5, -0.25, -0.5, 1.5, 1, -1.5])
  assert.equal(float.length, float.readUInt32LE(4) + 8)

  assert.equal(peakLevel(buffer), 1.5)
  const loud = wave(buffer, 0, { full: peakLevel(buffer) }), level = await bytes(loud.blob)
  assert.equal(loud.clipped, false)
  assert.equal(level.readInt16LE(44 + 10), 32767)
  assert.equal(level.readInt16LE(44 + 14), -32768)
})

test('normalizing silence keeps the floating point samples at zero', async () => {
  const silent = sound([0])
  const file = await bytes(wave(silent, 0, { bits: 32, full: peakLevel(silent) }).blob)
  assert.deepEqual([file.readFloatLE(58), file.readFloatLE(62)], [0, 0])
})

function replaceWorker(t) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'Worker')
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'Worker', prior)
    else delete globalThis.Worker
  })
  return value => Object.defineProperty(globalThis, 'Worker', { value, configurable: true })
}

function stereo() {
  const length = 2 * 65536 + 3
  const left = new Float32Array(length), right = new Float32Array(length)
  left.set([0, 0.25, -0.5, 1.1], 65534)
  right.set([0, -2, 0], length - 3)
  return { length, sampleRate: 44100, getChannelData: side => side ? right : left }
}

async function sameWave(actual, expected) {
  assert.equal(actual.blob.type, 'audio/wav')
  assert.equal(actual.clipped, expected.clipped)
  assert.equal(actual.silent, expected.silent)
  assert.deepEqual(await bytes(actual.blob), await bytes(expected.blob))
}

test('the bundled worker measures the entire mix before writing one WAV in bounded transfers', async t => {
  const buffer = stereo()
  const original = [0, 1].map(side => buffer.getChannelData(side).slice())
  let pending = 0, replies = 0, stopped = 0
  const transfers = [], urls = []
  let failAt = -1, modules = 0
  const worker = replaceWorker(t)
  worker(class {
    constructor(url) {
      urls.push(url)
      this.thread = waveThread(url)
      this.thread.on('message', data => {
        replies++
        pending--
        this.onmessage({ data })
      })
      this.thread.on('error', () => this.onerror(new Event('error')))
    }
    postMessage(data, transfer) {
      transfers.push({ pending: ++pending, bytes: transfer.reduce((n, b) => n + b.byteLength, 0) })
      if (data.module instanceof WebAssembly.Module) modules++
      if (transfers.length === failAt) {
        structuredClone(data, { transfer })
        return queueMicrotask(() => this.onerror(new Event('error')))
      }
      this.thread.postMessage(data, transfer)
    }
    terminate() { stopped++; void this.thread.terminate() }
  })
  for (const bits of [16, 24, 32]) {
    for (const normalize of [false, true]) {
      const progress = []
      const actual = await waveAsync(buffer, bits, normalize ? 1e-5 : undefined, undefined, n => progress.push(n))
      await sameWave(actual, wave(buffer, 0, { bits, full: normalize ? 2 : 1 }))
      assert.equal(progress.at(-1), 1)
      assert.ok(progress.every((v, i) => v > (progress[i - 1] ?? 0)))
    }
  }
  assert.equal(replies, 27, 'three blocks, three depths, one plain pass and two normalized passes')
  const low = sound(new Float32Array(131072).fill(0.25/32768))
  await sameWave(await waveAsync(low, 16, undefined, undefined, undefined, 'auto'),
    wave(low, 0, {bits:16, dither:'auto'}))
  await sameWave(await waveAsync(buffer, 24, 1e-5, undefined, undefined, 'auto'),
    wave(buffer, 0, { bits:24, full:2, dither:'auto' }))
  assert.equal(replies, 35)
  assert.equal(stopped, 8)
  const marked = sound(Float32Array.from({ length: 131073 }, (_, i) => Math.cos(i * .08) / 1024))
  const dither = { ...standard, curve: 'Focus C', color: 'High', seed: 52 }
  const expected = wave(marked, 0, { bits: 24, dither })
  await sameWave(await waveAsync(marked, 24, undefined, undefined, undefined, dither), expected)
  failAt = transfers.length + 2
  await assert.rejects(waveAsync(marked, 24, undefined, undefined, undefined, dither), /WAV worker stopped/)
  assert.equal(transfers.length, failAt)
  assert.equal(modules, 8, 'one compiled module per integer job, never per block or float file')
  assert.equal(stopped, 10)
  assert.ok(urls.every(url => !resolveObjectURL(url)))
  assert.ok(transfers.every(t => t.pending === 1 && t.bytes > 0 && t.bytes <= 512 * 1024))
  for (const side of [0, 1]) assert.deepEqual(buffer.getChannelData(side), original[side])
})

test('a browser WAV job requires its worker for every block of both passes', async t => {
  const buffer = stereo()
  const worker = replaceWorker(t)
  worker(class { constructor() { throw new DOMException('Blocked', 'SecurityError') } })
  await assert.rejects(waveAsync(buffer, 32, 1e-5), /could not start its worker/)
  for (const failAt of [2, 5]) {
    let calls = 0, stopped = 0
    worker(class {
      postMessage(data, transfer) {
        const { channels, bits, full } = structuredClone(data, { transfer })
        if (++calls === failAt) return queueMicrotask(() => this.onerror(new Event('error')))
        const block = { ...buffer, length: channels[0].length, getChannelData: i => channels[i] }
        const encoded = () => {
          const chunk = wave(block, 0, { bits, full })
          return { blob: chunk.blob.slice(44), state: data.state, flags: Number(chunk.clipped) | (chunk.silent ? 0 : 2) }
        }
        queueMicrotask(() => this.onmessage({ data: { start: data.start, result: full === undefined ? peakLevel(block) : encoded() } }))
      }
      terminate() { stopped++ }
    })
    await assert.rejects(waveAsync(buffer, 24, 1e-5), /WAV worker stopped/)
    assert.equal(calls, failAt)
    assert.equal(stopped, 1)
  }
})

test('a worker-side message decoding failure rejects without local replay', async t => {
  let failures = 0, stopped = 0
  replaceWorker(t)(class {
    constructor(url) { this.source = resolveObjectURL(url).text() }
    async postMessage(data, transfer) {
      structuredClone(data, { transfer })
      const scope = { postMessage: reply => this.onmessage({ data: reply }) }
      runInNewContext(await this.source, scope)
      failures++
      scope.onmessageerror()
    }
    terminate() { stopped++ }
  })
  const input = sound([.5, -.25, .125])
  const dither = { ...standard, curve:'Focus A' }
  await assert.rejects(waveAsync(input, 16, undefined, undefined, undefined, dither), /unreadable/)
  assert.equal(failures, 1)
  assert.equal(stopped, 1)
})

test('cancellation interrupts a pending WAV worker and either pass of a local encode', async t => {
  const buffer = stereo()
  let stopped = 0
  const worker = replaceWorker(t)
  worker(class {
    postMessage() {}
    terminate() { stopped++ }
  })
  const job = new AbortController()
  const pending = waveAsync(buffer, 32, 1e-5, job.signal)
  job.abort()
  await assert.rejects(pending, { name: 'AbortError' })
  assert.equal(stopped, 1)
  worker(undefined)
  for (const after of [0, 0.5]) {
    const local = new AbortController()
    let last = 0
    await assert.rejects(waveAsync(buffer, 16, 1e-5, local.signal, done => {
      last = done
      if (done > after) local.abort()
    }), { name: 'AbortError' })
    assert.ok(last > after && last < after + 0.5)
  }
})

test('a plain archive checks the encoded name and file count before writing 16-bit fields', async () => {
  const file = { name: 'a', blob: new Blob([]) }
  await assert.rejects(zip([{ ...file, name: 'ü'.repeat(32768) }]), RangeError)
  await assert.rejects(zip(Array(65536).fill(file)), RangeError)
})

test('invalid samples fail both WAV formats before any file is returned', async () => {
  const buffer = sound([.25, NaN, -.5], [Infinity, .125, -Infinity])
  assert.throws(() => peakLevel(buffer), /Invalid WAV sample/)
  for (const bits of [16,24,32]) {
    assert.throws(() => wave(buffer, 0, { bits }), /Invalid WAV sample/)
    await assert.rejects(waveAsync(buffer, bits, 1e-5), /Invalid WAV sample/)
  }
})

test('missing, stale, malformed and stalled WAV blocks cannot produce a partial result', async t => {
  const worker = replaceWorker(t)
  const input = sound([.25, -.5])
  const reply = { blob: new Blob([new Uint8Array(16)]), flags: 2, state: new Float64Array(8) }
  for (const data of [null, {start: 4, result: reply}, {start: 0, result: 0},
    {start: 0, result: {...reply, blob: new Blob([])}},
    {start: 0, result: {...reply, state: Float64Array.of(NaN)}},
    {start: 0, result: {...reply, flags: 128}}]) {
    let stopped = 0
    const progress = []
    worker(class {
      postMessage() { queueMicrotask(() => this.onmessage({data})) }
      terminate() { stopped++ }
    })
    await assert.rejects(waveAsync(input, 32, undefined, undefined, value => progress.push(value)), /WAV/)
    assert.deepEqual(progress, [])
    assert.equal(stopped, 1)
  }
  t.mock.timers.enable({apis:['setTimeout']})
  worker(class { postMessage() {} terminate() {} })
  const stalled = waveAsync(input, 32)
  t.mock.timers.tick(30_001)
  await assert.rejects(stalled, /WAV worker timed out/)
})

test('an archive of tracks opens with the system unzip', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'export-'))
  t.after(() => rm(folder, { recursive: true }))
  const entries = [
    { name: 'Audio 01 - Bass.wav', blob: wave(sound([0, 0.5, 1]), 0).blob },
    { name: 'Audio 02 - Ünïcode ♪.wav', blob: wave(sound([0.1, 0.2]), 0, { bits: 24 }).blob },
    { name: 'empty.wav', blob: new Blob([]) },
  ]
  const file = join(folder, 'tracks.zip')
  await writeFile(file, await bytes(await zip(entries, new Date(2026, 11, 30, 18, 25, 40))))
  assert.match(execFileSync('unzip', ['-t', file], { encoding: 'utf8' }), /No errors detected/)
  const listing = execFileSync('unzip', ['-Z', '-T', file], { encoding: 'utf8' })
  assert.match(listing, /stor 20261230\.182540 Audio 01 - Bass\.wav/)
  for (const { name, blob } of entries)
    assert.deepEqual(execFileSync('unzip', ['-p', file, name.replace(/[^ -~]+/g, '*')]), await bytes(blob), name)
})

test('a render that starts inside the song turns pages from the bar it starts in', () => {
  const page = { ...generatorDefaults(generators.roadbook), auto: 1 }
  const score = () => {
    const s = new StepSequence()
    s.clock(120, 16)
    s.setGenerator(1, { ...s.generator(1), active: 'roadbook', patches: { roadbook: page } })
    return s
  }
  const notes = s => JSON.stringify(s.messages().map(m => [m.seconds, ...m.bytes]))
  const read = (seconds, start) => {
    const s = score()
    s.turnAhead(seconds, start)
    return s.laps(() => notes(s))
  }
  const fromZero = read(8)
  assert.equal(fromZero.length, 4)
  assert.equal(new Set(fromZero).size, 4, 'every bar has its own page')
  // The page in view stays until the first bar line after the start.
  assert.deepEqual(read(8, 6).slice(3), fromZero)
  assert.deepEqual(read(7, 7).slice(3), fromZero)
  assert.equal(read(2, 6).length, 1, 'one bar needs no other page')
  assert.equal(read(2).length, 1)

  // Reading in pauses gives the same laps, and leaves the score as it was between them.
  const s = score()
  s.turnAhead(8)
  const whole = notes(s), laps = []
  for (const { lap, left } of s.eachLap(() => notes(s))) {
    laps.push(lap)
    assert.equal(left, 4 - laps.length)
    assert.equal(notes(s), whole)
  }
  assert.deepEqual(laps, fromZero)
})

test('a loop export waits for the pre-delay of every room in the way', t => {
  const project = new MusicProject()
  t.after(() => project.close())
  const near = (seconds, why) => assert.ok(Math.abs(longestGap(project.settings) - seconds) < 1e-9, why + ': ' + longestGap(project.settings))
  const room = (bus, name) => stripDevices(project, bus).find(d => d.entry.key === 'strip:' + name)
  near(6, 'the longest echo')
  const bus = project.addAudioTrack()
  addStripDevice(project, bus, 'strip:MISTBANK')
  project.tune({ audioTempo: 30 })
  // Four beats of two seconds, and half as much again for the dotted note.
  room(bus, 'MISTBANK').settings.write({ audioMistMix: 100, audioMistClock: 1, audioMistFeel: 2 })
  near(18, 'one dotted bar at 30 BPM')
  addStripDevice(project, 'Master', 'strip:BLKH0LE')
  room('Master', 'BLKH0LE').settings.write({ audioHoleMix: 50, audioHolePre: 12000 })
  near(30, 'the second room hears the first')
  room(bus, 'MISTBANK').setBypassed(true)
  near(18, 'a room that is off adds nothing')
})

test('three serial Reverbs can hide the last hit for nine seconds before it reaches the export', t => {
  const song = new MusicProject()
  t.after(() => song.close())
  const strip = song.addAudioTrack()
  song.tune({ audioTempo: 30 })
  for (let i = 0; i < 3; i++) addStripDevice(song, strip, 'strip:Reverb')
  const rooms = stripDevices(song, strip).filter(d => d.entry.key === 'strip:Reverb')
  assert.equal(rooms.length, 3)
  for (const room of rooms) room.settings.write({
    audioReverbMix: 100, audioDelayBeats: 8, audioPredelay: 1000, audioWander: 0, audioStereoOffset: 0,
  })
  const gap = () => longestGap({ ...song.settings, hostedChains: song.inserts.order })
  const tail = followTail(0, 0, gap())
  for (let frame = 1024; frame < 9 * 48000; frame += 1024) assert.equal(tail.read(0), undefined)
  assert.equal(tail.read(.01), undefined)
  assert.equal(gap(), 15)
  rooms[0].setBypassed(true)
  rooms[1].settings.write({ audioReverbMix: 0 })
  assert.equal(gap(), 9)
  // A negative offset puts the extra wait on the left ear.
  rooms[2].settings.write({ audioRoom: 0, audioStereoOffset: -120, audioWander: 12 })
  assert.ok(Math.abs(gap() - 9.144) < 1e-9)
  song.tune({ audioTempo: 120 })
  assert.ok(Math.abs(gap() - 7.644) < 1e-9)
})

test('a loop export waits for serial SPACEDUB heads on the strip and Master', t => {
  const song = new MusicProject()
  t.after(() => song.close())
  song.tune({ audioTempo: 40 })
  const bus = song.addAudioTrack()
  const [track, master] = [bus, 'Master'].map(id => {
    addStripDevice(song, id, 'strip:SPACEDUB')
    const dub = stripDevices(song, id).find(d => d.entry.key === 'strip:SPACEDUB')
    dub.settings.write({
      audioDubModel: 2, audioDubMix: 100, audioEchoClock: 5, audioEchoMode: 2,
      audioEchoFeedback: 0, audioEchoAge: 0, audioEchoDuck: 0,
    })
    return dub
  })
  // A hit on the last sixteenth at 40 BPM arrives 9 seconds later, 8.625 s past the bar.
  const gap = longestGap(song.settings)
  const tail = followTail(0, 0, gap)
  for (let frame = 1024; frame < 8.625 * 48000; frame += 1024) assert.equal(tail.read(0), undefined)
  assert.equal(tail.read(.0559), undefined)
  assert.ok(tail.read(0, true).seconds >= 8.625)
  track.setBypassed(true)
  const single = longestGap(song.settings)
  assert.ok(single < gap)
  master.settings.write({ audioDubMix: 0 })
  assert.equal(longestGap(song.settings), 6)
  track.setBypassed(false)
  assert.equal(longestGap(song.settings), single)
  track.settings.write({ audioEchoMachine: 7 })
  assert.equal(longestGap(song.settings), 6, 'a phaser has no tape heads to wait for')
})

test('a loop export waits for the slow echoes of the rack, and for every copy of an effect', async t => {
  const song = new MusicProject()
  t.after(() => song.close())
  song.sequence.clock(30, 24)
  const bus = song.addAudioTrack()
  const near = (seconds, why) => {
    const gap = longestGap(song.settings, song.inserts.order)
    assert.ok(Math.abs(gap - seconds) < 1e-9, why + ': ' + gap)
  }
  /** Adds one more of an effect and returns it. */
  const add = (key, patch, strip = bus) => {
    const uid = addStripDevice(song, strip, key)
    const device = () => stripDevices(song, strip).find(d => d.uid === uid)
    device().settings.write(patch)
    return device
  }
  near(6, 'nothing there')
  // One bar takes 12 s. A window of 2 s can play backwards.
  const bar = { division: 12, spanMode: 1, windowMs: 2000 }
  const first = add('constellation:spillway', bar)
  near(6 + 14, 'Spillway')
  add('constellation:spillway', bar)
  near(6 + 28, 'its copy')
  // The render has room for two such silences, each with a second to spare, and a second more.
  const { OfflineAudioContext } = globalThis
  t.after(() => { if (OfflineAudioContext) globalThis.OfflineAudioContext = OfflineAudioContext; else delete globalThis.OfflineAudioContext })
  let frames
  globalThis.OfflineAudioContext = class { constructor(_, length) { frames = length; throw Error('seen') } }
  await assert.rejects(renderSong(song, 12, undefined, { wrap: true }), /seen/)
  assert.ok(frames >= (12 + 2 * 34 + 3) * 48000, 'room for ' + frames / 48000 + ' s')
  first().setBypassed(true)
  near(6 + 14, 'the first one is off')
  // Eight taps, a quarter note of 2 s apart. Free time can go up to 1.5 s.
  add('constellation:opalfall', { division: 6 }, 'Master')
  near(6 + 14 + 16, 'Opal Falls')
  add('constellation:opalfall', { division: 0 }, 'Master')
  near(6 + 14 + 16 + 12, 'its copy in free time')
  // The rooms and the tape of the Studio, each twice.
  const dub = { audioDubModel: 2, audioDubMix: 100, audioEchoMachine: 5 }, room = { audioHoleMix: 50, audioHolePre: 5000 }
  const other = song.addAudioTrack()
  for (const [key, patch, seconds] of [['strip:SPACEDUB', dub, 4.5], ['strip:BLKH0LE', room, 5]]) {
    const before = longestGap(song.settings, song.inserts.order)
    add(key, patch, other)
    near(before + seconds, key)
    add(key, patch, other)
    near(before + 2 * seconds, 'the copy of ' + key)
  }
})

test('a loop export through many slow echoes stays under half a gigabyte and still ends', async t => {
  const song = new MusicProject()
  t.after(() => song.close())
  song.sequence.clock(30, 24)
  const bus = song.addAudioTrack()
  const { OfflineAudioContext } = globalThis
  t.after(() => { if (OfflineAudioContext) globalThis.OfflineAudioContext = OfflineAudioContext; else delete globalThis.OfflineAudioContext })
  let bytes, frames
  globalThis.OfflineAudioContext = class {
    constructor(channels, length) { bytes = 4 * channels * length; frames = length; throw Error('seen') }
  }
  for (let count = 1; count <= 50; count++) {
    // Two pages of 24 beats at 30 BPM hold a sound back for up to 60 s.
    const uid = addStripDevice(song, bus, 'constellation:rifflelive')
    stripDevices(song, bus).find(d => d.uid === uid).settings.write({ beats: 24 })
    if (![1, 10, 12, 50].includes(count)) continue
    const gap = longestGap(song.settings, song.inserts.order)
    assert.equal(gap, 6 + 60 * count)
    // A short file and the longest one.
    for (const seconds of [12, 600]) {
      const text = count + ' Riffles and ' + seconds + ' s'
      await assert.rejects(renderSong(song, seconds, undefined, { wrap: true }), /seen/, text)
      assert.ok(bytes <= 2 ** 29, text + ' ask for ' + bytes + ' bytes')
      const room = seconds + 2 * gap + 3
      assert.ok(frames >= Math.min(room, 2 ** 26 / 48000 - 2) * 48000, text + ' have ' + frames / 48000 + ' s')
    }
    // Far more blocks than a call takes as arguments.
    const tail = followTail(0, 0, gap)
    let end
    for (let i = 0; !end && i * 1024 < (gap + 2) * 48000; i++) end = tail.read(0)
    assert.deepEqual(end, { seconds: 0, fade: 0, audible: false })
  }
})

test('the tail after a loop ends with the sound, not after a fixed time', () => {
  const block = 1024 / 48000
  const follow = (level, sure) => {
    const tail = followTail(sure)
    for (let i = 0; i * block < 60; i++) {
      const end = tail.read(level(i * block), (i + 1) * block >= 60)
      if (end) return { ...end, at: i * block }
    }
  }
  const near = (a, b, by) => assert.ok(Math.abs(a - b) < by, a + ' is not ' + b)
  // Down 60 dB in 12 seconds reaches −100 dB after 20.
  const reverb = follow(t => 10 ** (-t / 4))
  near(reverb.seconds, 20, 0.05)
  near(reverb.at, 27, 0.05)
  assert.equal(reverb.audible, false)
  // Echoes six seconds apart are one tail.
  near(follow(t => (t % 6 < 0.1 && t < 31 ? 0.5 ** (t / 6) : 0)).seconds, 30.1, 0.05)
  near(follow(() => 0).seconds, 0, 1e-9)
  // A room can wait much longer than that before its first echo.
  const late = (gap) => {
    const tail = followTail(0, 0, gap)
    for (let i = 0; i * block < 60; i++) {
      const end = tail.read(i * block > 14 && i * block < 16 ? 0.5 : 0, (i + 1) * block >= 60)
      if (end) return end.seconds
    }
  }
  near(late(6), 0, 1e-9)
  near(late(18), 16, 0.05)
  // Hiss under a decaying note is left out without a word. An endless note is reported.
  const hiss = follow(t => Math.max(10 ** (-t), 1e-4))
  assert.ok(hiss.seconds > 3 && hiss.seconds < 5 && !hiss.audible, JSON.stringify(hiss))
  const drone = follow(() => 0.3)
  assert.deepEqual([drone.seconds, drone.fade, drone.audible], [0.5, 0.5, true])
  // A device that runs on can need its whole pass, at an even level. That is known
  // beforehand, so it is no sound that never ends.
  const pass = follow(t => (t < 32 ? 0.3 : 0), 32)
  near(pass.seconds, 32, 0.05)
  assert.deepEqual([pass.fade, pass.audible], [0, false])
  const ringing = follow(t => (t < 32 ? 0.3 : 0.3 * 10 ** ((32 - t) / 2)), 32)
  assert.ok(ringing.seconds > 38 && !ringing.audible, 'its echo after that belongs to it too')
  assert.deepEqual(follow(() => 0.3, 16).audible, true, 'an endless sound after it is still reported')
  // A very long hall reaches the cap and fades there.
  const hall = follow(t => 10 ** (-t / 40))
  near(hall.seconds, 60, 0.05)
  assert.deepEqual([hall.fade, hall.audible], [0.5, true])
})

test('Auto dither preserves sub-LSB levels with independent channels, silence, headroom and block parity', async t => {
  replaceWorker(t)(undefined)
  for (const bits of [16, 24]) {
    const width = bits / 8
    const samples = new Float32Array(131072).fill(.25 / 2 ** (bits - 1))
    const buffer = sound(samples)
    assert.ok(wave(buffer, 0, { bits, dither: 'off' }).silent)
    const encoded = wave(buffer, 0, { bits, dither: 'auto' })
    assert.equal(encoded.silent, false)
    assert.equal(encoded.clipped, false)
    const file = await bytes(encoded.blob)
    let left = 0, right = 0, energy = 0, cross = 0
    for (let i = 44; i < file.length; i += 2 * width) {
      const l = file.readIntLE(i, width), r = file.readIntLE(i + width, width)
      assert.ok(Math.abs(l) <= 1 && Math.abs(r) <= 1)
      left += l
      right += r
      energy += (l - .25) ** 2
      cross += (l - .25) * (r - .25)
    }
    const n = samples.length
    for (const sum of [left, right]) assert.ok(Math.abs(sum/n - .25) < .006)
    assert.ok(Math.abs(energy/n - .25) < .006)
    assert.ok(Math.abs(cross/n) < .006)
    const half = (file.length - 44) / 2
    assert.ok(!file.subarray(44,44+half).equals(file.subarray(44+half)))
    await sameWave(await waveAsync(buffer, bits, undefined, undefined, undefined, 'auto'), encoded)
    const blank = wave(sound([0, -0, 0, -0]), 0, { bits, dither: 'auto' })
    assert.ok(blank.silent && !blank.clipped)
    assert.ok((await bytes(blank.blob)).subarray(44).every(x => !x))
    assert.equal(wave(sound([-1,1]), 0, { bits, dither: 'auto' }).clipped, false)
    assert.equal(wave(sound([1.2]), 0, { bits, dither: 'auto' }).clipped, true)
  }
  const floating = sound([0, 1e-8, 1.25, -1.75])
  await sameWave(wave(floating, 0, { bits: 32, dither: 'auto' }), wave(floating, 0, { bits: 32 }))
})

// Test-only scalar oracle. This never ships in a WAV worker or the player.
// Generate a single continuous stream so a bug at the 65536-frame boundary
// cannot agree with a second invocation of the same broken kernel.
function referenceTriangular(input, bits, dither) {
  const { top, shift, hold, seed, color, gain, a, b } = ditherPlan(dither, bits, input.sampleRate)
  const width = bits / 8
  const bytes = Buffer.alloc(input.length * width * 2)
  function uniform(index) {
    let x = Math.imul(index + 1, 0x9e3779b1) ^ seed
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296
  }
  for (const side of [0, 1]) {
    let e1 = 0, e2 = 0, last = 0, zeros = Math.max(0, hold)
    for (const [i, value] of input.getChannelData(side).entries()) {
      zeros = value ? 0 : zeros + 1
      if (hold >= 0 && zeros > hold) {
        e1 = e2 = last = 0
        continue
      }
      const draw = i * 4 + side * 2
      const triangle = uniform(draw) - uniform(draw + 1)
      const noise = gain * (triangle + color * last)
      const w = value * top - a * e1 + b * e2
      const q = Math.round(w + noise)
      if (q < -top || q >= top) e1 = e2 = last = 0
      else {
        last = triangle
        e2 = e1
        e1 = q - w
      }
      bytes.writeIntLE(Math.max(-top, Math.min(top - 1, q)) << shift, (i * 2 + side) * width, width)
    }
  }
  return bytes
}

test('Dither kernel matches the scalar oracle across curves, precision, color and block boundaries', async t => {
  replaceWorker(t)(undefined)
  const compiled = await prepareDither()
  assert.ok(compiled instanceof WebAssembly.Module)
  assert.equal(await prepareDither(), compiled)
  const original = WebAssembly.Instance
  let calls = 0
  t.mock.method(WebAssembly, 'Instance', function (module) {
    const { memory, channel } = new original(module).exports
    return { exports: { memory, channel(...args) { calls++; return channel(...args) } } }
  })
  const n = 65536 + 149
  const samples = Float32Array.from({ length: n }, (_, i) => Math.sin(i / 7) * Math.exp(-i / 3600))
  samples.set([0, .5, -.5, 1.5, -3.5, -0, 1, -1, .25, -.25], 102)
  samples.fill(0, 65536 - 4740, 65536 + 132)
  const input = sound(samples, samples.slice().reverse())
  for (const [i, curve] of curves.entries()) {
    for (const bits of [16,24]) {
      const dither = {
        ...standard, curve, precision: i % 2 ? bits - 4 : 0, seed: -227 * i,
        color: ['Low','Flat','High'][i%3], level: ['Optimum','Low','High'][(i + bits)%3],
      }
      const data = { ...input, sampleRate: [44100,48000,88200,96000,176400,192000][i%6] }
      const encoded = await waveAsync(data, bits, undefined, undefined, undefined, dither)
      await sameWave(encoded, wave(data, 0, { bits, dither }))
      const expected = referenceTriangular(data, bits, dither)
      assert.deepEqual((await bytes(encoded.blob)).subarray(-expected.length), expected)
      assert.ok(encoded.left && encoded.right && encoded.saturated && encoded.clipped)
    }
  }
  assert.equal(calls, curves.length*2*2*2*2, 'both channels and both blocks really ran in WebAssembly')
  const loud = { ...standard, curve:'Focus C', color:'High', level:'High', precision:8, clip:false }
  await assert.rejects(waveAsync(input,16,undefined,undefined,undefined,loud), /PCM overload/)
  const normalized = await waveAsync(input,16,1e-5,undefined,undefined,loud)
  assert.equal(normalized.saturated, false)
  await sameWave(normalized, wave(input,0,{bits:16,full:3.5,dither:loud}))
  const safe = sound([0, 1, 2, -2, 0, 0])
  await sameWave(await waveAsync(safe,32,undefined,undefined,undefined,loud), wave(safe,0,{bits:32}))
})

test('Custom precision is left aligned and never causes PCM readers to infer a smaller byte width', async () => {
  for (const bits of [16,24]) {
    for (const precision of [8,12,16,20,24].filter(p => p <= bits)) {
      const dither = { ...standard, precision, method:'Round' }
      const input = sound([0, .25, -.25, 1, -1, 5, -5])
      const actual = await waveAsync(input,bits,undefined,undefined,undefined,dither)
      const data = await bytes(actual.blob)
      const shift = bits - precision
      const header = shift && shift < 8 ? 68 : 44
      assert.equal(data.readUInt16LE(20), header === 68 ? 0xfffe : 1)
      if (header === 68) assert.equal(data.readUInt16LE(38), precision)
      assert.equal(data.readUInt16LE(34), bits)
      assert.equal(data.readUInt32LE(header-4), input.length*bits/4)
      const unit = 2**shift, top = 2**(bits-1)
      const codes = Array.from({length:input.length}, (_, i) => data.readIntLE(header+i*bits/4,bits/8))
      assert.deepEqual(codes, [0,top/4,-top/4,top-unit,-top,top-unit,-top])
    }
  }
  const input = sound([.75/32768,-.75/32768,.5/32768,-.5/32768])
  for (const method of ['Rectangular','Round','Truncate']) {
    const dither = { ...standard, method }
    const result = await waveAsync(input,16,undefined,undefined,undefined,dither)
    await sameWave(result, wave(input,0,{bits:16,dither}))
    if (method === 'Rectangular') continue
    const data = await bytes(result.blob)
    assert.deepEqual([0,1,2,3].map(i=>data.readInt16LE(44+4*i)), method==='Round' ? [1,-1,1,0] : [0,0,0,0])
  }
  assert.throws(() => wave({...input,length:2**30},0), /RIFF/)
  assert.equal(readDither({method:'stale'}),'auto')
  assert.deepEqual(readDither({method:'Triangular',color:3,precision:53,curve:'unknown'}),standard)
  assert.throws(() => wave(input, 0, { dither: null }), /Unknown WAV dither/)
  await assert.rejects(waveAsync(input,16,undefined,undefined,undefined,{method:'triangular',clip:false}),
    /Unknown WAV dither/)
})

test('invalid PCM fails independently of Auto Black, even on the final frame', async t => {
  replaceWorker(t)(undefined)
  const bad = sound([.5, Infinity, NaN], [.25, -.125, .5])
  const mixed = sound([0, .5, Infinity])
  for (const [input, dither] of [
    [bad, { ...standard, method:'Round', clip:false }],
    [bad, standard],
    [mixed, standard],
    [mixed, { ...standard, autoBlack:false }],
  ]) {
    assert.throws(() => wave(input,0,{dither}), /Invalid WAV sample/)
    await assert.rejects(waveAsync(input,16,undefined,undefined,undefined,dither), /Invalid WAV sample/)
  }
})

test('Noise shaping redistributes error energy and each stream has independent noise', async () => {
  const n = 131072
  const input = sound(new Float32Array(n).fill(.25/32768))
  const white = await bytes(wave(input,0,{ dither: standard }).blob)
  for (const curve of curves) {
    const dither = { ...standard, curve, seed: 1 }
    const { a,b } = ditherPlan(dither,16,48000)
    const output = await bytes((await waveAsync(input,16,undefined,undefined,undefined,dither)).blob)
    let mean=0, power=0, lag1=0, lag2=0, cross=0, e1=0, e2=0
    for (let i=44;i<output.length;i+=4) {
      const e=output.readInt16LE(i)-.25
      mean+=e
      power+=e*e
      cross+=e*(white.readInt16LE(i)-.25)
      lag1+=e*e1
      lag2+=e*e2
      e2=e1
      e1=e
    }
    assert.ok(Math.abs(mean/n)<.01 && Math.abs(cross/n)<.01,curve)
    // Autocorrelation of the shaped error 0.25 * [1,-a,b] convolved with its reverse.
    assert.ok(Math.abs(power/n-.25*(1+a*a+b*b))<.023,curve)
    assert.ok(Math.abs(lag1/n+.25*a*(1+b))<.022,curve)
    assert.ok(Math.abs(lag2/n-.25*b)<.019,curve)
  }
  const blank=sound(new Float32Array(n))
  assert.ok(wave(blank,0,{dither:standard}).silent)
  assert.ok(!wave(blank,0,{dither:{...standard,autoBlack:false}}).silent)
  const crossing = new Float32Array(n)
  for (let i=0;i<65000;i+=2) crossing[i]=.125
  const gated = await waveAsync(sound(crossing),16,undefined,undefined,undefined,standard)
  const data = await bytes(gated.blob)
  assert.ok(Array.from({length:128},(_,i)=>data.readInt16LE(48+8*i)).some(Boolean))
  assert.ok(data.subarray(44+70000*4).every(v=>!v))
  assert.ok(gated.blacked)
})

test('minified integer exports reject blocked Wasm, failed module cloning and a partial kernel trap', async () => {
  const {outputFiles} = await build({
    entryPoints: ['examples/mixer/wave.ts'], platform:'browser', target:'es2022',
    minify:true, format:'iife', globalName:'audio', bundle:true, write:false,
  })
  const input = sound(Float32Array.from({length:65538},(_,i)=>Math.sin(i*.003)*.00003))
  const dither = {...standard, curve:'Focus C', color:'Low', seed:44}
  let calls=0, transfers=0
  class NoTransfer {
    postMessage({module}) {
      if (module instanceof WebAssembly.Module) transfers++
      throw new DOMException('Cannot clone', 'DataCloneError')
    }
    terminate() {}
  }
  const trapping = {
    Memory: WebAssembly.Memory, compile: WebAssembly.compile,
    Instance: class {
      constructor(module) {
        const {memory,channel} = new WebAssembly.Instance(module).exports
        this.exports = {memory, channel(...args) {
          calls++
          if (args[1]) throw new WebAssembly.RuntimeError('Second channel failed')
          return channel(...args)
        }}
      }
    },
  }
  for (const [api, Worker, reason] of [
    [undefined, undefined, /WebAssembly/],
    [{compile:async()=>{throw new Error('Blocked')}}, undefined, /compilation failed/],
    [WebAssembly,NoTransfer,/could not receive/],
    [trapping, undefined, /Second channel failed/],
  ]) {
    const isolated = runInNewContext(outputFiles[0].text+';audio', {
      WebAssembly:api, Worker, Blob, URL, atob, setTimeout, clearTimeout,
    })
    await assert.rejects(isolated.waveAsync(input,24,undefined,undefined,undefined,dither),reason)
    if (!api) {
      assert.throws(() => isolated.wave(input,0,{bits:24,dither}), /WebAssembly/)
      assert.ok(isolated.wave(input,0,{bits:32}).blob.size > 0)
    }
  }
  const blocked = runInNewContext(outputFiles[0].text+';audio', {
    WebAssembly:{compile:()=>new Promise(()=>{})}, Blob, URL, atob,
    setTimeout: callback => { queueMicrotask(callback); return 1 }, clearTimeout() {},
  })
  await assert.rejects(blocked.waveAsync(input, 24), /timed out/)
  const browser = runInNewContext(outputFiles[0].text+';audio', {
    document:{}, WebAssembly, Blob, URL, atob, setTimeout, clearTimeout,
  })
  await assert.rejects(browser.waveAsync(input, 32), /requires a worker/)
  assert.equal(calls,2,'the second-channel failure must stop the job before the next block')
  assert.equal(transfers,1)
})
