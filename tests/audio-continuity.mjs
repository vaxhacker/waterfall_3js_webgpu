import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

export function playbackTests({ playbackLatency, playbackStats, PulseClock, scheduleAhead, processorSource, tapeSource, watchMeter }) {
  test('only a small reported CPU budget requests extra playback headroom', () => {
    for (const count of [1, 2, 3, 4]) assert.equal(playbackLatency(count), 0.048)
    for (const count of [undefined, 0, NaN, -1, 2.5, 5, 8, 24, Infinity]) assert.equal(playbackLatency(count), 0.024)
  })

  test('output underruns come only from observed browser playback', () => {
    const sample = { totalDuration: 12, underrunEvents: 4, underrunDuration: 0.029 }
    assert.equal(playbackStats({}), undefined)
    const read = (patch) => playbackStats({ playbackStats: { ...sample, ...patch } })
    for (const patch of [
      { totalDuration: 0 }, { underrunDuration: -1 }, { underrunDuration: NaN }, { underrunEvents: 0.5 },
    ]) assert.equal(read(patch), undefined)
    assert.deepEqual(read({}), { underrunEvents: 4, underrunDuration: 0.029 })
    assert.deepEqual(read({ underrunEvents: 0, underrunDuration: 0 }), { underrunEvents: 0, underrunDuration: 0 })
  })

  test('hidden Tape and Glue meters stop sending messages while their audio continues', () => {
    for (const source of [processorSource, tapeSource]) {
      let Processor
      let reports = 0
      runInNewContext(source(), {
        sampleRate: 48000,
        AudioWorkletProcessor: class {
          port = { postMessage: () => reports++ }
        },
        registerProcessor(_, type) { Processor = type },
      })
      const params = Object.fromEntries(Processor.parameterDescriptors.map(({ name, defaultValue }) =>
        [name, Float32Array.of(name === 'Mix' || name === 'audioGlueMix' ? 100 : defaultValue)]))
      const input = [Float32Array.from({ length: 128 }, (_, i) => Math.sin(i * Math.PI / 16) * 0.4)]
      const output = [new Float32Array(128), new Float32Array(128)]
      const processor = new Processor({ processorOptions: { live: true, seed: 100, insert: true } })
      const render = count => {
        for (let i = 0; i < count; i++) assert.equal(processor.process([input], [output], params), true)
      }
      render(60)
      assert.ok(output[0].some(v => Math.abs(v) > 0.01))
      assert.equal(reports, 0)
      let requests = 0
      const node = {
        context: { currentTime: 1 },
        port: { postMessage(data) { requests++; processor.port.onmessage({ data }) } },
      }
      for (let i = 0; i < 30; i++) watchMeter(node)
      assert.equal(requests, 1)
      render(180)
      assert.ok(reports >= 7 && reports <= 10)
      const previous = reports
      render(180)
      assert.equal(reports, previous)
      assert.ok(output[0].some(v => Math.abs(v) > 0.01))
      node.context.currentTime += 1
      watchMeter(node)
      render(1)
      assert.equal(reports, previous + 1)
      processor.port.onmessage({ data: 'close' })
      assert.equal(processor.process([input], [output], params), false)
    }
  })

  test('a delayed timer keeps the straight and swung score intact at 200 BPM', () => {
    const clock = new PulseClock()
    const attacks = []
    const tick = 15 / 200
    clock.resume(0, 0.008)
    for (let i = 0; i < 36; i++) {
      const now = i * 0.19
      clock.schedule(now, now + 0.008 + scheduleAhead, tick, 50, p => attacks.push(p))
      if (!i) continue
      const beat = (now - 0.008) / tick
      assert.ok(Math.abs(clock.at(now) - beat) < 1e-7, 'current pulse fell out of history')
      assert.equal(clock.stepAt(now), attacks.findLast(point => point.swung <= now).step)
    }
    for (const [i, attack] of attacks.entries()) {
      assert.equal(attack.step, i)
      assert.ok(Math.abs(attack.swung - (0.008 + tick * (i + (i % 2) / 2))) < 1e-7)
    }
  })
}

// Use deterministic instruments and the shipped deck graph. No GPU, audio
// device, time-sensitive callback deadline or input permission is needed.
export async function renderPlayback(page, source) {
  const result = await page.evaluate(async source => {
    const { audioDefaults, audioNodes, createMixer, createRainmaker, createStudio, mixerBuses, scheduleAhead, SoundMixer } =
      await import(`data:text/javascript;base64,${btoa(unescape(encodeURIComponent(source)))}`)
    const rate = 48000
    const offline = seconds => new OfflineAudioContext(2, Math.ceil(seconds * rate), rate)
    const peak = x => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
    const patch = {
      ...audioDefaults, audioResponse: 0, audioLevel: 75, audioRainmaker: 100,
      audioMixRainmakerSolo: 1, audioMixRainmakerTapeB: -60, audioRainmakerTilt: 12, audioTempo: 200,
    }
    // A long frame used to skip part of this continuous instrument.
    async function rain(period) {
      const ctx = offline(1.1)
      const studio = createStudio(ctx)
      studio.update(1, 1, patch, 0)
      for (let t = period; t < 1.1; t += period) studio.schedule(t)
      await studio.ready
      const pcm = await ctx.startRendering()
      studio.close()
      return pcm.getChannelData(0)
    }
    const steady = await rain(0.04), busy = await rain(0.19)
    const difference = peak(steady.map((v, i) => v - busy[i]))

    // At pause the current buffer should finish its fade. The original
    // note's snapshot must still exist even with the longer schedule.
    const ctx = offline(0.2)
    const voice = createRainmaker(audioNodes(ctx), ctx.destination)
    voice.update(patch, 0)
    voice.schedule(patch, 0.008, 0.008 + scheduleAhead)
    const pause = ctx.suspend(0.072)
    const recording = ctx.startRendering()
    await pause
    const lag = ctx.currentTime - voice.read()?.time
    const at = Math.round(ctx.currentTime * rate)
    voice.silence()
    await ctx.resume()
    const samples = (await recording).getChannelData(0)
    const release = peak(samples.subarray(at, at + 240))
    const after = peak(samples.subarray(at + 1536))
    voice.close()

    // A cold, flat strip should need no detector tap. Engage and release
    // two compressors on opposite-polarity signals while the clock runs.
    // Even as the common delay changes, their unity outputs must null.
    const pair = offline(0.5)
    let gains = 0
    const createGain = pair.createGain.bind(pair)
    pair.createGain = () => { gains++; return createGain() }
    const desk = createMixer(audioNodes(pair), pair.destination, createGain(), pair.destination)
    for (const [id, sign] of [['Falls', 1], ['Drone', -1]]) {
      const wave = pair.createOscillator()
      wave.frequency.value = 110
      const amount = createGain()
      amount.gain.value = 0.1 * sign
      wave.connect(amount).connect(desk.inputs[id])
      wave.start()
    }
    const settings = { ...audioDefaults, audioFxFallsGlueRatio: 1, audioFxDroneGlueRatio: 1 }
    desk.update(settings)
    const coldGains = gains
    for (let n = 0; n < 20; n++) desk.update(settings)
    const extraGains = gains - coldGains
    const jobs = [2, 0, 1, 0].map((ahead, i) => pair.suspend(0.06 + i * 0.09).then(async () => {
      settings.audioFxFallsGlueLookahead = ahead
      settings.audioFxFallsGlueMix = ahead ? 100 : 0
      settings.audioFxDroneGlueMix = ahead ? 100 : 0
      desk.update(settings)
      await desk.ready
      return pair.resume()
    }))
    const [pcm] = await Promise.all([pair.startRendering(), ...jobs])
    const residual = peak(pcm.getChannelData(0))
    desk.close()

    // Reverse a morph before several ramps have completed. A quick
    // succession of cuts must keep the output and avoid a hard splice.
    const scene = offline(1.2)
    const engine = new SoundMixer(scene)
    const output = engine.output
    const a = {
      ...audioDefaults, audioResponse: 0, audioLevel: 75, audioCarrier: 100, audioCarrierHz: 110,
      audioMixCarrierSolo: 1, audioMixCarrierTapeB: -60, routes: {}, macroMap: [], flow: 12, freeze: 0,
    }
    const b = { ...a, audioCarrierHz: 165 }
    engine.update(12, 6, a, 0)
    await engine.ready
    const edits = [[0.21, 0.25], [0.23, 0.88], [0.24, 0.14], [0.28, 0.9], [0.30, 1],
      [0.42, 0], [0.48, 0], [0.73, 0]]
    const events = edits.map(([time, progress]) => scene.suspend(time).then(async () => {
      if (progress) engine.transition(a, { mode: 'Match', target: b, progress, complete: progress === 1 })
      else if (time < 0.45) engine.jump(b, a)
      else if (time < 0.5) engine.jump(a, b)
      engine.update(12, 6, time > 0.45 || progress ? b : a, time)
      await engine.ready
      if (output !== engine.output) throw Error('capture output changed')
      return scene.resume()
    }))
    const [audio] = await Promise.all([scene.startRendering(), ...events])
    engine.close()
    const signal = audio.getChannelData(0)
    const jump = peak(signal.map((v, i) => i ? v - signal[i - 1] : 0))
    return { difference, level: peak(steady), lag, release, after, coldGains, strips: mixerBuses.length,
      extraGains, residual, jump, carrier: peak(signal) }
  }, source)
  const info = JSON.stringify(result)
  assert.ok(result.level > 0.001 && result.difference < 1e-6, info)
  assert.ok(result.lag >= 0 && result.lag < 0.009 && result.release > 1e-5 && result.after < 1e-6, info)
  assert.ok(result.coldGains <= 10 * result.strips && result.extraGains === 0, info)
  assert.ok(result.residual < 1e-5, info)
  assert.ok(result.carrier > 0.02 && result.jump < 0.01, info)
  console.log('Audio continuity', result)
}
