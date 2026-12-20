import assert from 'node:assert/strict'

// Inspect the real detector filters at exact audio-clock positions. The
// oscillators and input buffers must be inaudible, even with the gate open.
export async function checkDetector(page) {
  const result = await page.evaluate(async () => {
    const { Sidechain, defaults, chainPresets, addChainRoutes, liveSettings } = window.detector
    async function render(ctx, times, read) {
      const pauses = times.map((time, i) =>
        ctx.suspend(time).then(async () => {
          try {
            read(i)
          } finally {
            await ctx.resume()
          }
        }),
      )
      const [buffer] = await Promise.all([ctx.startRendering(), ...pauses])
      for (const ear of [0, 1])
        if (!buffer.getChannelData(ear).every((x) => x === 0)) throw Error('Audible detector input')
    }

    // In phase, opposite polarity, right only, then a five-millisecond
    // burst one frame before the read. The final read should find silence.
    const rates = []
    for (const rate of [32000, 44100, 48000, 96000, 192000]) {
      const ctx = new OfflineAudioContext(2, rate, rate)
      const src = ctx.createBufferSource()
      src.buffer = ctx.createBuffer(2, ctx.length, rate)
      for (const ear of [0, 1]) {
        const data = src.buffer.getChannelData(ear)
        for (let i = 0; i < data.length; i++) {
          const t = i / rate
          const gain =
            t < 0.15 ? 1 : t < 0.3 ? (ear ? -1 : 1) : t < 0.45 ? ear : Number(t >= 0.5 && t < 0.505)
          data[i] = gain * 0.5 * Math.sin(2 * Math.PI * 1000 * t)
        }
      }
      const settings = { ...defaults, chainGain: 0, chainPeak: 0 }
      const chain = new Sidechain(
        () => src,
        () => settings,
      )
      await chain.connect('Mix')
      src.start()
      const inputs = []
      await render(ctx, [0.14, 0.29, 0.44, 0.533, 0.65], () => {
        chain.tick(settings, 1 / 30)
        inputs.push(chain.input)
      })
      rates.push({ rate, inputs })
      chain.disconnect()
    }

    // A separate mono tone centred inside each preset's passband should
    // move every suggested route, including negative-depth ducking.
    const ctx = new OfflineAudioContext(2, 24000, 48000)
    const probes = []
    for (const preset of chainPresets) {
      const s = { ...defaults, ...preset.patch, ...addChainRoutes(defaults, preset), audioPad: 56 }
      const tone = ctx.createOscillator()
      tone.frequency.value = Math.sqrt(s.chainLow * s.chainHigh)
      const chain = new Sidechain(
        () => tone,
        () => s,
      )
      await chain.connect('Mix')
      tone.start()
      tone.stop(0.2)
      probes.push({ chain, preset, s })
    }
    await render(ctx, [0.12, 0.42], (i) => {
      for (const { chain, s, preset } of probes) {
        chain.tick(s, i ? 30 : 0.12)
        if (i) {
          if (!(Math.abs(chain.value) < 0.0001)) throw Error(`Stuck detector ${preset.name}`)
          chain.disconnect()
          continue
        }
        const live = liveSettings(s, { time: 0, signalTime: 0 }, chain.value)
        for (const [key, amount] of Object.entries(preset.suggestions))
          if (!((live[key] - s[key]) * amount * s.chainDepth > 0)) throw Error(`${preset.name} ${key}`)
      }
    })
    return { rates, presets: probes.length }
  })
  for (const { rate, inputs } of result.rates) {
    const expected = [Math.SQRT1_2 * 0.5, Math.SQRT1_2 * 0.5, 0.25, 0.121, 0]
    inputs.forEach((value, i) => {
      assert.ok(Math.abs(value - expected[i]) < 0.002, `${rate} Hz stage ${i}: ${value}`)
    })
  }
  console.log(
    'Sidechain',
    result.presets,
    'presets, stereo phase and short bursts at',
    result.rates.map((r) => r.rate),
  )
}

// A 100 ms mono loop with a peak of 0.5 and RMS of sqrt(1/8). This goes
// through the same File, decodeAudioData and looping source as a user WAV.
export function toneFile() {
  const rate = 48000
  const pcm = Buffer.alloc(rate / 5)
  for (let i = 0; i < pcm.length / 2; i++)
    pcm.writeInt16LE(Math.round(16384 * Math.sin((2 * Math.PI * 1000 * i) / rate)), 2 * i)
  const header = Buffer.alloc(44)
  header.write('RIFF')
  header.writeUInt32LE(36 + pcm.length, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(rate, 24)
  header.writeUInt32LE(rate * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([header, pcm])
}

export async function checkFile(page, side) {
  const file = side.locator('input[type=file]')
  const tune = (patch) =>
    side.evaluate((panel, detail) => panel.dispatchEvent(new CustomEvent('tune', { detail })), patch)
  await tune(
    await page.evaluate(() => ({
      ...window.detector.defaults,
      chainGain: 0,
      chainAdsr: 100,
      chainThreshold: -12,
      chainEqCHz: 1000,
      chainCompThreshold: -18,
      chainCompRatio: 12,
      chainCompKnee: 0,
      chainCompAttack: 1,
      chainCompTrim: -18,
    })),
  )
  await file.setInputFiles({ name: 'tone.wav', mimeType: 'audio/wav', buffer: toneFile() })
  await page.waitForFunction(() => window.source.mode === 'File' && window.source.stage === 'Sustain')
  const rms = () => page.waitForFunction(() => Math.abs(window.source.input - Math.sqrt(1 / 8)) < 0.005)
  await rms()
  await tune({ chainEqCGain: -18 })
  await page.waitForFunction(
    () => window.source.stage === 'Idle' && Math.abs(window.source.input - 0.0445) < 0.002,
  )
  // Move the same cut from EQ to the detector filter. Only the latter
  // should leave a loud signal at the compressor's input.
  await tune({ chainCompress: true })
  await page.waitForFunction(
    () => window.source.input > 0.008 && window.source.input < 0.025 && window.source.reduction < 0.1,
  )
  await tune({ chainEqCGain: 0, chainHigh: 100 })
  await page.waitForFunction(() => window.source.input < 0.01 && window.source.reduction > 7)
  await tune({ chainCompress: false, chainLow: 3000, chainHigh: 200 })
  await page.waitForFunction(() => window.source.input > 0.34 && window.source.reduction === 0)
  await tune({ chainLow: 35, chainHigh: 9000, chainPeak: 100 })
  await page.waitForFunction(() => Math.abs(window.source.input - 0.5) < 0.005)
  await tune({ chainPeak: 0 })
  await rms()
  await side.getByRole('button', { name: 'Disconnect input' }).click()
  await file.setInputFiles({ name: 'invalid.wav', mimeType: 'audio/wav', buffer: Buffer.from('not a WAV') })
  await page.waitForFunction(() => !window.source.mode && window.source.message.includes('Could not open'))
}
