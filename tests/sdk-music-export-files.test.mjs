import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { ownElements } from './midi/shared-process.mjs'

const studio = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
      export { wave, peakLevel } from '@waterfallmusic/sdk/wave'
      export { zip } from '@waterfallmusic/sdk/zip'
      export { StepSequence } from '@waterfallmusic/sdk/sequence'
      export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
      export { followTail, longestGap, renderSong, tailSeconds } from '@waterfallmusic/sdk/transport'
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
const { wave, peakLevel, zip, StepSequence, generators, generatorDefaults, followTail, longestGap, renderSong, tailSeconds, MusicProject, addStripDevice, stripDevices } =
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

test('a plain archive checks the encoded name and file count before writing 16-bit fields', async () => {
  const file = { name: 'a', blob: new Blob([]) }
  await assert.rejects(zip([{ ...file, name: 'ü'.repeat(32768) }]), RangeError)
  await assert.rejects(zip(Array(65536).fill(file)), RangeError)
})

test('a non-finite frame cannot silence the normalized WAV or escape into a float file', async () => {
  const buffer = sound([.25, NaN, -.5], [Infinity, .125, -Infinity])
  const full = peakLevel(buffer)
  const pcm = await bytes(wave(buffer, 0, { full }).blob)
  assert.deepEqual(Array.from({ length: 6 }, (_, i) => pcm.readInt16LE(44 + 2 * i)),
    [16384, 0, 0, 8192, -32768, 0])
  const real = await bytes(wave(buffer, 0, { bits: 32 }).blob)
  assert.deepEqual(Array.from({ length: 6 }, (_, i) => real.readFloatLE(58 + 4 * i)),
    [.25, 0, 0, .125, -.5, 0])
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
