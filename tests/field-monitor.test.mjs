import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/simulation/instruments/field/field-monitor.ts'],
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

const { outputFiles: extras } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'simulation/instruments/field/field-library', 'simulation/instruments/field/field-design', 'simulation/instruments/field/field-player', 'simulation/scenes/sharing/config', 'simulation/settings/settings',
      'simulation/modulation/modulation', 'simulation/sound/mixer/mixer', 'interface/apps/instrument-catalog', 'interface/sound/mixer/mixer-address',
    ].map(name => `export * from './src/${name}'`).join('\n'),
  },
  platform:'node', format:'esm', bundle:true, write:false, minify:true, target:'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(extras[0].contents).toString('base64')}`)

test('legacy scenes keep their exact Fg2 loop and new controls save on Field alone', () => {
  const legacy = { ...m.defaults }
  const changed = { ...m.preset(0), audioFieldTake: 3, audioFieldIn: 15, audioFieldOut: 73,
    audioFieldAttack: 32, audioFieldRelease: 16, routes: { audioFieldOut: 3 } }
  for (const key of Object.keys(m.fieldDials.controls)) {
    delete legacy[key]
    assert.equal(m.instrumentFor(key), 'field')
    assert.ok(m.assignable(key))
    assert.deepEqual(m.mixerAddress(key), { track:'Field', device:'Source' })
  }
  assert.deepEqual(m.validateSettings(legacy), m.defaults)
  const patch = m.presetPatch(0, changed)
  const read = m.validateSettings(m.restorePatch(0, JSON.parse(JSON.stringify(patch)), () => Error('bad')))
  for (const key of [...Object.keys(m.fieldDials.controls), 'routes', 'audioApollo', 'audioGrains'])
    assert.deepEqual(read[key], changed[key], key)
  assert.throws(() => m.validateSettings({ ...changed, audioFieldTake: m.fieldRecordings.length }))
})

test('wave boundaries are sample-aligned at device rates and every fade remains bounded', () => {
  const original = m.fieldRegion(m.defaults)
  for (const rate of [16000, 22050, 32000, 44100, 48000, 96000, 192000]) {
    const clip = { start: .35, buffer: { length: rate * 24, sampleRate: rate } }
    const whole = m.fieldWindow(clip, original)
    assert.equal(whole.shaped, false)
    // 350 ms is a half-frame boundary at 22.05 kHz.
    assert.equal(whole.frames + Math.round(whole.offset * rate), clip.buffer.length)
    assert.ok(Math.abs(whole.duration - 23.65) * rate <= .500001)
    for (const [start, end, attack, release] of [[0, 80, 0, 0], [43, 74, 33, 12], [99, 1, 50, 50]]) {
      const region = m.fieldRegion({ audioFieldIn: start, audioFieldOut: end,
        audioFieldAttack: attack, audioFieldRelease: release })
      const cut = m.fieldWindow(clip, region)
      assert.ok(cut.duration > .23 && cut.duration < 23.65)
      assert.ok(cut.offset + cut.duration < 24.0001)
      assert.ok(cut.rate >= 8000)
      assert.equal(cut.frames / cut.rate, cut.duration)
      const samples = new Float32Array(cut.frames)
      m.fieldEnvelope(samples, cut.rate, region)
      assert.equal(samples[0], 0)
      assert.equal(samples.at(-1), 0)
      assert.ok(samples[samples.length >> 1] > .999)
      assert.ok(samples.every(x => Number.isFinite(x) && x >= 0 && x <= 1))
    }
  }
})

test('silent optional takes do not fetch and rapid changes cannot resurrect a stale decode', async () => {
  const ctx = { currentTime: 0 }
  let decodes = 0, drops = 0, starts = 0
  const downloads = []
  const shelf = {
    request(index) {
      let resolve
      const ready = new Promise(finish => { resolve = finish })
      downloads.push({ index, resolve })
      decodes++
      return { ready, release() { drops++ } }
    },
    listen(key, clip) {
      starts++
      return { clip, key, references: 1, started: ctx.currentTime, duration: 8, disconnect() {} }
    },
  }
  const gain = () => ({ connect() {}, gain: {} })
  const player = m.createFieldPlayer({ ctx, gain, set() {} }, shelf, gain(), gain())
  const selected = { ...m.defaults, audioFieldTake: 2, audioField: 70 }
  player.update({ ...selected, audioField: 0 })
  assert.equal(player.view(), undefined)
  assert.equal(decodes, 0)
  player.update(selected)
  const slow = player.ready
  for (let i = 0; i < 400; i++) {
    ctx.currentTime = i / 10000
    player.update({ ...selected, audioFieldTake: 3 })
  }
  assert.equal(drops, 1)
  assert.equal(decodes, 1, 'the sweep coalesces while device time is inside the edit window')
  ctx.currentTime = .1
  const live = { ...selected, audioFieldTake: 3 }
  player.update(live)
  const clip = { start: 0, buffer: { length: 8, numberOfChannels: 0, duration: 8, sampleRate: 1 } }
  downloads[1].resolve(clip)
  await player.ready
  downloads[0].resolve(clip)
  await slow
  assert.equal(player.view().take, 3)
  for (let i = 1; i < 36000; i++) {
    ctx.currentTime = .1 + i/60
    player.update(live)
  }
  assert.equal(starts, 1)
  assert.equal(decodes, 2)
  player.close()
  player.update(selected)
  assert.equal(decodes, 2)
})

test('each optional recording has source and rights notices, a short preview and a bounded MP3', async () => {
  const { readFile, stat } = await import('node:fs/promises')
  const text = await readFile('public/THIRD-PARTY-NOTICES.txt', 'utf8')
  const previews = JSON.parse(await readFile('src/interface/instruments/field/field-previews.json', 'utf8'))
  assert.match(text, /creativecommons.org\/publicdomain\/zero\/1.0\//)
  assert.equal(m.fieldRecordings[0].file, 'water')
  const peaks = new Set()
  for (const { file, source } of m.fieldRecordings) {
    const trace = previews[file]
    assert.equal(Buffer.from(trace,'base64').length, 128)
    peaks.add(trace)
    assert.ok(text.includes(source), source)
    if (file === 'water') continue
    const path = `audio/field/${file}.mp3`
    const { size } = await stat(`public/${path}`)
    assert.ok(text.includes(path))
    assert.ok(size > 600000 && size < 700000)
  }
  assert.equal(peaks.size, m.fieldRecordings.length)
})
