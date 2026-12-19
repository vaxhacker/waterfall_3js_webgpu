import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/sound'
      export * from './src/sim/audio-design'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  write: false,
  format: 'esm',
})
const source = outputFiles[0].text
const { audioAdvice, audioControls, audioDefaults, audioPresets, FallsAudio, grainShape, joinLoop, rooms } =
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))

test('all audio presets carry complete, valid patches without enabling playback', () => {
  const keys = Object.keys(audioDefaults).sort()
  assert.deepEqual(keys, Object.keys(audioControls).sort())
  assert.deepEqual(keys, Object.keys(audioAdvice).sort())
  for (const [name, patch] of Object.entries(audioPresets)) {
    assert.deepEqual(Object.keys(patch).sort(), keys, name)
    for (const k of keys) {
      const [, lo, hi] = audioControls[k]
      assert.ok(patch[k] >= lo && patch[k] <= hi && audioAdvice[k], name + ' ' + k)
    }
  }
  const audio = new FallsAudio()
  audio.update(20, 1, false, audioPresets.IDM)
  assert.equal(audio.enabled, false)
  assert.equal(audio.output, undefined)
  assert.equal(audio.capture(), undefined)
  audio.close()
})

test('windowed grains stay inside the source at both transposition and playhead limits', () => {
  for (const audioPitch of [-24, 0, 24]) {
    for (const audioPlayhead of [0, 50, 100]) {
      const patch = { ...audioDefaults, audioPlayhead, audioPitch, audioSpread: 100, audioGrainSize: 600 }
      const grains = [0, 0.5, 1].map((u) => grainShape(patch, 5, u, u))
      for (const grain of grains) {
        assert.ok(grain.offset >= 0 && grain.offset + grain.rate * grain.length <= 5)
        assert.ok(Math.abs(grain.pan) <= 1 && grain.level > 0 && grain.level <= 1)
        assert.equal(grain.rate, 2 ** (audioPitch / 12))
      }
      assert.ok(grains[0].offset < grains[2].offset)
    }
  }
})

test('the loop crossfade joins both channels without a full-scale jump', () => {
  const tracks = [1, -1].map((sign) =>
    Float32Array.from({ length: 2000 }, (_, i) => (i < 1000 ? sign : -sign)),
  )
  const start = joinLoop({
    length: 2000,
    sampleRate: 1000,
    numberOfChannels: 2,
    getChannelData: (i) => tracks[i],
  })
  assert.equal(start, 0.35)
  for (const samples of tracks) assert.ok(Math.abs(samples.at(-1) - samples[350]) < 0.01)
})

const files = [...rooms.map(({ file }) => file).filter(Boolean), 'audio/water.wav']
test('bundled field recording and measured spaces have stereo WAVE headers', async () => {
  for (const path of files) {
    const data = await readFile('public/' + path)
    assert.equal(data.toString('ascii', 8, 12), 'WAVE')
    assert.equal(data.readUInt16LE(22), 2)
    assert.ok(data.length > 100000)
  }
})

// Opt in alongside the browser tests. Unit tests stay usable without Chrome.
if (process.env.CASCADE_AUDIO_BROWSER)
  test('Chrome renders the studio online and offline', async () => {
    const { chromium } = await import('playwright-core')
    const browser = await chromium.launch({ channel: 'chrome', headless: true })
    const data = Object.fromEntries(
      await Promise.all(files.map(async (file) => [file, await readFile('public/' + file)])),
    )
    try {
      for (const offline of [false, true]) {
        const page = await browser.newPage()
        const errors = []
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('console', (message) => {
          if (['error', 'warning'].includes(message.type())) errors.push(message.text())
        })
        await page.route('https://cascade.test/**', (route) => {
          const file = new URL(route.request().url()).pathname.slice(1)
          if (!file) return route.fulfill({ contentType: 'text/html', body: '<title>Audio</title>' })
          return route.fulfill({ contentType: 'audio/wav', body: data[file] })
        })
        if (offline) {
          const embedded = Object.fromEntries(
            files.map((file) => [file, 'data:audio/wav;base64,' + data[file].toString('base64')]),
          )
          await page.setContent(
            '<script type="application/json" id="cascade-audio">' + JSON.stringify(embedded) + '</script>',
          )
        } else await page.goto('https://cascade.test/')
        const report = await page.evaluate(async (source) => {
          const { FallsAudio, audioPresets } = await import(
            'data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(source)))
          )
          const decoded = []
          const decode = AudioContext.prototype.decodeAudioData
          AudioContext.prototype.decodeAudioData = async function (data) {
            const buffer = await decode.call(this, data)
            decoded.push(buffer.duration)
            return buffer
          }
          const audio = new FallsAudio()
          const start = performance.now()
          await audio.toggle()
          const startup = performance.now() - start
          const ctx = audio.output.context
          const analyser = ctx.createAnalyser()
          audio.output.connect(analyser)
          const samples = new Float32Array(analyser.fftSize)
          const levels = {}
          const measure = async (key, duration) => {
            await new Promise((resolve) => setTimeout(resolve, duration))
            analyser.getFloatTimeDomainData(samples)
            levels[key] = Math.max(...samples.map(Math.abs))
          }
          for (const [name, patch] of Object.entries(audioPresets)) {
            audio.update(14, 4, false, patch)
            await measure(name, 350)
          }
          const solo = {
            ...audioPresets.Falls,
            audioDrops: 0,
            audioField: 0,
            audioRoar: 0,
            audioSpray: 0,
            audioReverb: 0,
          }
          audio.update(14, 4, false, { ...solo, audioGrains: 100, audioDensity: 48, audioGrainSize: 600 })
          await measure('grains', 750)
          audio.update(14, 4, false, { ...solo, audioPad: 100 })
          await measure('drone', 850)
          const capture = audio.capture()
          const track = capture.track.readyState
          capture.detach()
          capture.detach()
          capture.track.stop()
          audio.update(14, 4, true)
          await measure('paused', 400)
          await audio.toggle()
          await measure('muted', 100)
          audio.close()
          return { levels, decoded, track, startup }
        }, source)
        console.log({ offline, ...report, errors })
        assert.deepEqual(errors, [])
        assert.equal(report.decoded.length, files.length)
        assert.equal(report.track, 'live')
        for (const [key, peak] of Object.entries(report.levels)) {
          if (['muted', 'paused'].includes(key)) assert.ok(peak < 1e-5, key)
          else assert.ok(peak > 0.001 && peak < 0.8, key)
        }
        await page.close()
      }
    } finally {
      await browser.close()
    }
  })
