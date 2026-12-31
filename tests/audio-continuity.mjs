import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

export function playbackTests({
  audioDefaults, audioNodes, createMixer, hadDropouts, mixerBuses, playbackLatency, playbackStats, watchBlends, watchDropouts,
  PulseClock, scheduleAhead, processorSource, tapeSource, watchMeter,
}) {
  test('only a small reported CPU budget requests extra playback headroom', () => {
    for (const count of [1, 2, 3, 4]) assert.equal(playbackLatency(count), 0.048)
    for (const count of [undefined, 0, NaN, -1, 2.5, 5, 8, 24, Infinity]) assert.equal(playbackLatency(count), 0.024)
  })

  test('a computer that drops sound opens its next session with a longer buffer, for a month', () => {
    const saved = new Map(), before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    const storage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) }
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
    try {
      const stats = { totalDuration: 5, underrunEvents: 9, underrunDuration: 0.4 }
      const check = watchDropouts({ playbackStats: stats })
      let clock = Date.now()
      const wait = (seconds, lost = 0) => {
        clock += seconds * 1000
        stats.underrunDuration += lost
        check(clock)
      }
      // Starting up can miss a buffer. So can one busy moment an hour.
      for (let i = 0; i < 900; i++) wait(2, i % 100 === 50 ? 0.048 : 0)
      assert.equal(hadDropouts(clock), false)
      // Nothing is checked in a hidden tab or while the computer sleeps.
      wait(7200, 0.5)
      for (let i = 0; i < 30; i++) wait(2)
      assert.equal(hadDropouts(clock), false)
      wait(2, 0.06)
      wait(2, 0.06)
      assert.equal(hadDropouts(clock), true)
      const day = 86400_000, now = clock
      assert.equal(hadDropouts(now + 29 * day), true)
      assert.equal(hadDropouts(now + 31 * day), false)
      assert.equal(hadDropouts(now - day), false)
      watchDropouts({})()
      storage.getItem = storage.setItem = () => { throw Error('blocked') }
      assert.equal(hadDropouts(clock), false)
      wait(2, 1)
    } finally {
      if (before) Object.defineProperty(globalThis, 'localStorage', before)
      else delete globalThis.localStorage
    }
    for (const count of [undefined, 2, 24]) assert.equal(playbackLatency(count, true), 0.08)
  })

  test('only a blend that loses sound calls for a brief one, and full blends get another chance', () => {
    const minute = 60_000
    for (const counted of [true, false]) {
      const ctx = { currentTime: 0 }
      if (counted) ctx.playbackStats = { totalDuration: 5, underrunEvents: 9, underrunDuration: 3 }
      const check = watchBlends(ctx)
      let now = 0
      const play = (seconds, both, share = 0) => {
        let brief = false
        for (let i = 0; i < seconds * 50; i++) {
          now += 20
          ctx.currentTime += counted ? 0.02 : 0.02 * (1 - share)
          if (counted) ctx.playbackStats.underrunDuration += 0.02 * share
          brief ||= check(both, now)
        }
        return brief
      }
      // Good blends, a scene that loses sound alone, and a page that hangs.
      assert.equal(play(5, true) || play(20, false, 0.5) || play(5, true, 0.03), false)
      now += 9000
      assert.equal(play(5, true), false)
      assert.equal(play(5, true, 0.3), true)
      assert.equal(check(false, now + 4 * minute), true)
      now += 6 * minute
      assert.equal(play(5, true) || play(1, false), false)
      assert.equal(play(5, true, 0.3), true)
      // Twenty minutes now, halved by the good blend.
      assert.equal(check(false, now + 9 * minute), true)
      assert.equal(check(false, now + 11 * minute), false)
      // The next wait would be 40 minutes. Four good blends bring it to five.
      now += 11 * minute
      for (let i = 0; i < 4; i++) assert.equal(play(3, true) || play(1, false), false)
      assert.equal(play(5, true, 0.3), true)
      assert.equal(check(false, now + 4 * minute), true)
      assert.equal(check(false, now + 5 * minute), false)
    }
    // Chrome counts whole buffers, here of 80 ms.
    const ctx = { currentTime: 0, playbackStats: { totalDuration: 5, underrunEvents: 1, underrunDuration: 1 } }
    const check = watchBlends(ctx)
    assert.deepEqual([0, 0.08, 0.16, 0.24].map((lost, i) => {
      ctx.playbackStats.underrunDuration = 1 + lost
      return check(true, i * 20)
    }), [false, false, false, true])
    // A tab that comes back in the middle of a blend, and a loss from before
    // the browser had anything to count.
    const away = watchBlends(ctx)
    assert.equal(away(true, 0), false)
    ctx.playbackStats.underrunDuration += 0.4
    assert.equal(away(true, 60_000), false)
    const early = watchBlends(ctx), stats = ctx.playbackStats
    ctx.playbackStats = undefined
    assert.equal(early(true, 0), false)
    ctx.playbackStats = stats
    assert.equal(early(true, 20), false)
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

  test('submix edits move one dry wire, retain readers, validate the complete graph and follow solo', () => {
    const param = () => ({
      value: 1, cancelScheduledValues() {}, setTargetAtTime(x) { this.value = x }, setValueAtTime(x) { this.value = x },
      linearRampToValueAtTime() {},
    })
    const node = () => ({
      context: ctx, targets: new Set(),
      connect(target) { this.targets.add(target); return target },
      disconnect(target) {
        if (target) assert.ok(this.targets.delete(target), 'disconnected a stale wire')
        else this.targets.clear()
      },
    })
    const ctx = {
      state: 'running', currentTime: 0, sampleRate: 48000,
      createGain: () => ({ ...node(), gain: param() }),
      createStereoPanner: () => ({ ...node(), pan: param() }),
      createDelay: () => ({ ...node(), delayTime: param() }),
      createConstantSource: () => ({ ...node(), offset: param(), start() {}, stop() {} }),
    }
    ctx.destination = node()
    const desk = createMixer(audioNodes(ctx), ctx.destination, node(), ctx.destination, undefined, undefined, true)
    const frame = { ...audioDefaults, audioMixFieldTapeB: -5 }
    desk.update(frame)
    const strip = desk.strip('Field')
    const [main] = strip.output.targets
    const bass = node()
    desk.setMainPath('PanFord', bass)
    desk.submix({ PanFord: 'Field' })
    assert.deepEqual([...desk.strip('PanFord').output.targets], [desk.inputs.Field])
    desk.submix({})
    assert.deepEqual([...desk.strip('PanFord').output.targets], [bass])
    const reader = node()
    const unsubscribe = desk.connectTap('Field', 'mixer', reader)
    const sends = [...strip.balance.targets]
    assert.equal(sends.length, 2)
    const settings = { Field: 'Birds', Grains: 'Birds', Birds: 'Drums' }
    desk.submix(settings)
    settings.Field = 'Field'
    assert.deepEqual([...strip.output.targets], [reader, desk.inputs.Birds])
    assert.deepEqual([...desk.strip('Birds').output.targets], [desk.inputs.Drums])
    for (const broken of [{ Field: 'Field' }, { Field: 'Birds', Birds: 'Field' }, { Field: 'Master' },
      { Field: 'Birds', Birds: 'Grains', Grains: 'Field' }, { bad: 'Drums' }, null, []]) {
      assert.throws(() => desk.submix(broken))
      assert.deepEqual([...strip.output.targets], [reader, desk.inputs.Birds])
    }
    const active = () => mixerBuses.map(b => b.id).filter(id => desk.strip(id).dryOpen).sort()
    desk.update({ ...frame, audioMixFieldSolo: 1 })
    assert.deepEqual(active(), ['Birds', 'Drums', 'Field'])
    desk.update({ ...frame, audioMixBirdsSolo: 1 })
    assert.deepEqual(active(), ['Birds', 'Drums', 'Field', 'Grains'])
    desk.update({ ...frame, audioMixBirdsSolo: 1, audioMixFieldMute: 1 })
    assert.deepEqual(active(), ['Birds', 'Drums', 'Grains'])
    desk.update(frame)
    desk.submix({ Field: 'sends' })
    assert.deepEqual([...strip.output.targets], [reader])
    assert.deepEqual([...strip.balance.targets], sends)
    desk.submix({ Birds: 'Field' })
    assert.deepEqual([...strip.output.targets], [reader, main])
    unsubscribe()
    unsubscribe()
    assert.deepEqual([...strip.output.targets], [main])
    const post = desk.connectTap('Field', 'post', reader)
    assert.ok(strip.post.targets.has(reader))
    post()
    assert.equal(strip.post.targets.has(reader), false)
    const target = desk.inputs.Drums
    const hear = stage => desk.submix({}, undefined, { Drums: {bus:'Field', stage} })
    hear('pre')
    // A desk with strip outputs monitors the sum that reaches the first insert.
    const pre = strip.insert.tap('Source', () => {})
    assert.ok(desk.inputs.Field.targets.has(pre))
    assert.ok(pre.targets.has(target))
    assert.deepEqual([...strip.output.targets], [main])
    hear('post')
    assert.ok(!pre.targets.has(target))
    assert.ok(strip.post.targets.has(target))
    assert.equal(strip.postReaders, 1)
    const feeds = { Drums: {bus:'Field',stage:'mixer'}, Birds: {bus:'Field',stage:'post'} }
    desk.submix({}, undefined, feeds)
    assert.ok(!strip.post.targets.has(target))
    assert.ok(strip.post.targets.has(desk.inputs.Birds))
    assert.deepEqual([...strip.output.targets], [main, target])
    assert.throws(() => desk.submix({Field:'Drums'}, undefined, feeds), /already/)
    assert.throws(() => desk.submix({Drums:'Grains',Grains:'Field'}, undefined, feeds), /cycle/)
    assert.throws(() => desk.submix({},undefined,{...feeds,Field:{bus:'Birds',stage:'pre'}}),/cycle/)
    assert.throws(() => hear('invalid'), /tap/)
    assert.deepEqual([...strip.output.targets], [main, target])
    desk.submix({Drums:'Field'})
    assert.deepEqual([...strip.output.targets], [main])
    assert.ok(!strip.post.targets.has(desk.inputs.Birds))
    assert.equal(strip.postReaders, 0)
    const measure = () => sends.find(t => t !== strip.output).gain.value
    assert.throws(() => desk.submix({}, { TapeA: 'pre', TapeB: 'direct' }))
    desk.submix({}, { TapeA: 'legacy', TapeB: 'pre' })
    desk.update({ ...frame, audioMixFieldDry: -60, audioMixFieldMute: 1, audioMixFieldPan: -100 })
    assert.equal(strip.balance.targets.size, 1)
    assert.ok(strip.post.targets.has(sends.find(t => t !== strip.output)))
    assert.ok(Math.abs(measure() - 10 ** (-5 / 20)) < 1e-6)
    desk.submix({}, { TapeA: 'legacy', TapeB: 'post' })
    assert.equal(measure(), 0)
    desk.update({ ...frame, audioMixFieldDry: -12 })
    assert.ok(Math.abs(measure() - 10 ** (-17 / 20)) < 1e-6)
    desk.updateDry({ ...frame, audioMixFieldDry: -7 })
    assert.ok(Math.abs(measure() - 10 ** (-12 / 20)) < 1e-6)
    desk.submix({})
    assert.ok(Math.abs(measure() - 10 ** (-5 / 20)) < 1e-6)
    desk.close()
  })

  test('untouched strips stay flat until a live edit, inspection or shared delay needs the rack', async () => {
    const filters = [], markers = new Set()
    let gains = 0
    const param = () => ({
      value: 1, ramps: [], cancelScheduledValues() {}, setTargetAtTime() {}, setValueAtTime() {},
      linearRampToValueAtTime(value, time) { this.ramps.push([value, time]) },
    })
    const node = () => ({
      context: ctx, targets: new Set(),
      connect(target) { this.targets.add(target); return target },
      disconnect(target) {
        if (!target) this.targets.clear()
        else assert.ok(this.targets.delete(target), 'only disconnect an existing wire')
      },
    })
    const ctx = {
      state: 'running', currentTime: 0, sampleRate: 48000,
      audioWorklet: { async addModule() { throw Error('unavailable') } },
      createGain() { gains++; return { ...node(), gain: param() } },
      createStereoPanner: () => ({ ...node(), pan: param() }),
      createDelay: () => ({ ...node(), delayTime: param() }),
      createBiquadFilter() {
        const filter = { ...node(), frequency: param(), Q: param(), gain: param() }
        filters.push(filter)
        return filter
      },
      createConstantSource: () => ({
        ...node(), offset: param(), start() { markers.add(this) }, stop(time) { this.end = time ?? ctx.currentTime },
      }),
    }
    ctx.destination = node()
    const advance = time => {
      ctx.currentTime = time
      for (const marker of markers) if (marker.end <= time) {
        markers.delete(marker)
        marker.onended?.()
      }
    }
    const desk = createMixer(audioNodes(ctx), ctx.destination, node(), ctx.destination)
    const s = { ...audioDefaults, audioMixBirdsMute: 1, audioFxBirdsTapeBypass: 0, audioFxBirdsTapeMix: 100,
      audioFxBirdsGlueMix: 80, audioFxBirdsGlueBypass: 0 }
    desk.update(s)
    const cold = gains
    assert.ok(cold <= 4 * mixerBuses.length + 2)
    const falls = desk.insert('Falls')
    assert.ok(falls.hasEQ && !falls.processing)
    const birds = desk.insert('Birds')
    assert.equal(birds.tape, undefined)
    assert.equal(birds.glue, undefined)
    const [wire] = desk.inputs.Falls.targets
    advance(1)
    s.audioMixFallsMidHz = 5100
    desk.update(s)
    assert.equal(gains, cold)
    falls.scope.monitor({ lane: 0, band: 2 })
    assert.equal(filters.at(-1).frequency.value, 5100, 'solo uses the latest skipped frequency')
    const tap = stage => falls.tap(stage, () => {})
    assert.equal(tap('Source'), desk.inputs.Falls)
    assert.equal(new Set(['Source', 'Channel', 'Tape', 'EQ', 'Glue'].map(tap)).size, 5)
    assert.deepEqual(wire.gain.ramps, [[0, 1.004]])
    assert.deepEqual(tap('Glue').gain.ramps, [[1, 1.004]])
    advance(1.01)
    assert.equal(desk.inputs.Falls.targets.size, 1)
    assert.equal(wire.targets.size, 0)
    falls.scope.monitor()
    s.audioMixBirdsMute = 0
    s.audioToneBellsLow = 3
    s.audioMixFieldBass = 3
    desk.update(s)
    assert.ok(desk.insert('Bells').processing && desk.insert('Field').processing)
    await desk.ready
    assert.equal(birds.tape.state, 'unavailable')
    assert.equal(birds.glue.state, 'unavailable')
    s.audioMixBirdsMute = 1
    desk.update(s)
    assert.equal(birds.tape, undefined)
    assert.equal(birds.glue, undefined)
    desk.align({ sources: 0.01, returns: 0 })
    for (const { id } of mixerBuses) assert.equal(desk.insert(id).seconds, 0.01)
    desk.silence()
    advance(2)
    desk.update(audioDefaults)
    desk.close()
    for (const input of Object.values(desk.inputs)) assert.equal(input.targets.size, 0)
    assert.equal(markers.size, 0)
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
  assert.ok(result.coldGains <= 4 * result.strips + 2 && result.extraGains === 0, info)
  assert.ok(result.residual < 1e-5, info)
  assert.ok(result.carrier > 0.02 && result.jump < 0.01, info)
  console.log('Audio continuity', result)
}
