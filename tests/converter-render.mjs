import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Render the minified production processor, including the fixed wire,
// worklet loading and live changes through its actual AudioParams.
export async function checkConverterRender(page) {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        import { masterConverter } from './src/simulation/effects/converter/converter'
        import { converterDelay } from './src/simulation/effects/converter/converter-kernel'
        import { audioDefaults as defaults } from './src/simulation/sound/audio-design'
        import { SoundMixer } from './src/simulation/sound/sound-morph'
        window.converterFixture = { masterConverter, converterDelay, defaults, SoundMixer }
      `,
      resolveDir: process.cwd(),
    },
    target: 'es2022', minify: true, bundle: true, write: false,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const reports = await page.evaluate(async () => {
    const { masterConverter, converterDelay, defaults, SoundMixer } = window.converterFixture
    const clean = { ...defaults, audioConverterBypass: 0, audioConverterMix: 100,
      audioConverterFold: 0, audioConverterImages: 0, audioConverterJitter: 0, audioConverterDither: 0,
      audioConverterDrive: 0, audioConverterTrim: 0, audioConverterQuantizer: 0 }
    const peak = buffer => buffer.reduce((max, x) => Math.max(max, Math.abs(x)), 0)
    const bin = (x, frequency, start, end) => {
      let sin = 0, cos = 0
      const lo = Math.round(start * x.length), hi = Math.round(end * x.length)
      for (let i = lo; i < hi; i++) {
        const angle = 2 * Math.PI * frequency * i / x.length
        sin += x[i] * Math.sin(angle)
        cos += x[i] * Math.cos(angle)
      }
      return 2 * Math.hypot(sin, cos) / (hi - lo)
    }
    const results = []
    for (const rate of [32000, 44100, 48000, 96000]) {
      const ctx = new OfflineAudioContext(2, rate, rate)
      const emitter = ctx.createBufferSource()
      const buffer = ctx.createBuffer(2, rate, rate)
      const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
      const at = Math.round(rate * 0.04)
      for (let i = 0; i < rate; i++) {
        const angle = 2 * Math.PI * i / rate
        l[i] = i === at ? 0.5 : i < rate * 0.08 ? 0 : i < rate * 0.5 ? 0.3 * Math.sin(8000 * angle) : 0.32
        r[i] = i < rate * 0.08 ? 0 : i < rate * 0.5 ? 0.3 * Math.sin(2000 * angle) : -0.32
      }
      emitter.buffer = buffer
      // start() takes ownership of the original channel arrays.
      const original = l.slice()
      const target = ctx.createGain()
      target.connect(ctx.destination)
      const stage = masterConverter(emitter, target)
      const s = { ...clean }
      stage.update(s)
      await stage.ready
      if (stage.meter?.state !== 'active') throw Error('Converter worklet failed to open')
      const delay = Math.round(stage.seconds * rate)
      emitter.start()
      const edits = [
        [0.26, { audioConverterFold: 100, audioConverterImages: 100 }],
        [0.52, { audioConverterClock: 1, audioConverterQuantizer: 1, audioConverterBits: 2 }],
        [0.64, { audioConverterBits: 4 }],
        [0.73, { audioConverterMix: 0 }],
        [0.80, { audioConverterBypass: 1 }],
        [0.86, { audioConverterBypass: 0, audioConverterClock: 0, audioConverterRate: 11025, audioConverterMix: 100 }],
        [0.94, { audioConverterBypass: 1 }],
      ].map(([time, patch]) => ctx.suspend(time).then(async () => {
        Object.assign(s, patch)
        stage.update(s)
        await stage.ready
        return ctx.resume()
      }))
      const [pcm] = await Promise.all([ctx.startRendering(), ...edits])
      const left = pcm.getChannelData(0), right = pcm.getChannelData(1)
      results.push({
        rate, delay, expected: converterDelay(rate),
        impulse: left.indexOf(peak(left.subarray(0, rate * 0.075))) - at,
        alias: bin(left, 4000, 0.35, 0.47), cleanAlias: bin(left, 4000, 0.12, 0.23),
        image: bin(right, 10000, 0.35, 0.47), cleanImage: bin(right, 10000, 0.12, 0.23),
        native: left[Math.round(rate * 0.60)], four: left[Math.round(rate * 0.70)], restored: left[Math.round(rate * 0.92)],
        mixZero: left[Math.round(rate * 0.78)] === original[Math.round(rate * 0.78)],
        bypass: left.at(-1) === original.at(-1),
        jump: left.subarray(rate * 0.56).reduce((max, v, i, x) => Math.max(max, Math.abs(v - (x[i-1] ?? v))), 0),
      })
      stage.close()
    }

    // Inject a known value at the real Master detector feed. Alone it
    // rounds to zero. Glue lifts it to the first nonzero code, which the
    // downstream Limiter must catch on the existing capture connection.
    const rate = 48000
    const ctx = new OfflineAudioContext(2, rate / 4, rate)
    const mixer = new SoundMixer(ctx)
    const source = ctx.createConstantSource()
    source.offset.value = 0.16
    source.connect(mixer.keyTap)
    source.start()
    const s = { ...clean, routes: {}, macroMap: [], audioLevel: 0, audioConverterClock: 1, audioConverterQuantizer: 1,
      audioConverterBits: 2, audioGlueMix: 100, audioGlueRatio: 1, audioGlueMakeup: 6,
      audioLimiterBypass: 0, audioLimiterGain: 0, audioLimiterCeiling: -18 }
    mixer.update(1, 1, s, 0)
    await mixer.ready
    const tap = mixer.keyTap, output = mixer.output, channel = mixer.insert('Falls')
    const edit = ctx.suspend(0.12).then(async () => {
      const next = { ...s, audioConverterBypass: 1, audioLimiterBypass: 1 }
      mixer.jump(s, next)
      mixer.update(1, 1, next, 0.12)
      await mixer.ready
      if (mixer.insert('Falls') !== channel) throw Error('Master-only edit restarted a cue')
      if (tap !== mixer.keyTap || output !== mixer.output) throw Error('Master connection changed')
      return ctx.resume()
    })
    const [pcm] = await Promise.all([ctx.startRendering(), edit])
    const mixed = pcm.getChannelData(0)
    mixer.close()
    return { results, limited: mixed[4800], direct: mixed.at(-1) }
  })
  for (const item of reports.results) {
    const detail = JSON.stringify(item)
    assert.equal(item.delay, item.expected, detail)
    assert.equal(item.impulse, item.delay, detail)
    assert.ok(item.alias > 0.20 && item.cleanAlias < item.alias / 1000, detail)
    assert.ok(item.image > 0.03 && item.cleanImage < item.image / 1000, detail)
    assert.ok(Math.abs(item.native - 0.5) < 1e-6 && Math.abs(item.four - 0.375) < 1e-6, detail)
    assert.ok(item.mixZero && item.bypass && Math.abs(item.restored - 0.375) < 1e-5, detail)
    assert.ok(item.jump < 0.005, detail)
  }
  assert.ok(Math.abs(reports.limited - 10 ** (-18/20)) < 1e-5, String(reports.limited))
  assert.ok(Math.abs(reports.direct - 0.16 * 10 ** (6/20)) < 1e-4, String(reports.direct))
  console.log('Converter offline host rates and delays in frames', reports.results.map(item => [item.rate, item.delay]),
    'serial Master level', reports.limited)
}
