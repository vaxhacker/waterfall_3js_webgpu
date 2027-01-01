import { checkGrainChanges } from './grain-changes.mjs'
import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// The downloadable edition serializes a minified worklet into a Blob.
// Exercise that path in a secure context without starting the renderer.
export async function checkGrainRender(page) {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        import { audioDefaults as defaults } from './packages/waterfall-core/src/sim/audio-design'
        import { audioNodes } from './packages/waterfall-core/src/sim/audio-nodes'
        import { noteOutputs } from './packages/waterfall-core/src/sim/note-output'
        import { createGrains } from './packages/waterfall-core/src/sim/grain-player'
        import { grainStudies } from './packages/waterfall-core/src/sim/grain-studies'
        import { createStudio } from './packages/waterfall-core/src/sim/sound-studio'
        import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
        window.grainTools = { defaults, audioNodes, noteOutputs, createGrains, grainStudies, createStudio, SoundMixer }
      `,
      resolveDir: process.cwd(),
    },
    target: 'es2022', minify: true, bundle: true, write: false,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  await checkGrainChanges(page)
  const result = await page.evaluate(async () => {
    const { defaults, audioNodes, noteOutputs, createGrains, grainStudies, createStudio, SoundMixer } = window.grainTools
    const peak = (x) => x.reduce((a, v) => Math.max(a, Math.abs(v)), 0)
    const rms = (x) => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length)
    // Feed identical attacks through fresh and recycled outputs, side by
    // side in the same render. Suspend to advance the native audio clock.
    async function compareNotes(rate) {
      const ctx = new OfflineAudioContext(4, 2 * rate, rate)
      const nodes = audioNodes(ctx)
      const merge = ctx.createChannelMerger(4)
      merge.connect(ctx.destination)
      const outputs = [0, 2].map(offset => {
        const bus = nodes.gain(1)
        const ears = ctx.createChannelSplitter(2)
        bus.connect(ears)
        for (let ear = 0; ear < 2; ear++) ears.connect(merge, ear, offset + ear)
        return bus
      })
      let panners = 0
      const reuse = noteOutputs({ ...nodes, pan(x) { panners++; return nodes.pan(x) } })
      const curve = Float32Array.of(0, 1, 0.7, 0.2, 0)
      const schedule = batch => {
        for (let i = 0; i < 3; i++) {
          const source = ctx.createOscillator()
          source.frequency.value = 250 + 30 * i
          const at = ctx.currentTime + 0.005 + 0.01 * i
          const side = Math.sin(batch + 3 * i)
          const level = 0.08 + 0.01 * batch + 0.03 * i
          const end = at + 0.06
          const expected = nodes.gain(0)
          const filtered = batch % 2 && i !== 1
          const band = () => {
            const filter = nodes.filter('bandpass', 290)
            filter.Q.value = 70
            return filter
          }
          const input = filtered ? source.connect(band()) : source
          input.connect(expected).connect(nodes.gain(level)).connect(nodes.pan(side)).connect(outputs[0])
          const actual = reuse(source, outputs[1], end, side, level, filtered ? band() : undefined)
          for (const param of [expected.gain, actual]) {
            if (batch % 2) param.setValueCurveAtTime(curve, at, 0.06)
            else param.setValueAtTime(0, at).linearRampToValueAtTime(1, at + 0.01).exponentialRampToValueAtTime(0.0001, end)
          }
          source.start(at)
          source.stop(end)
        }
      }
      schedule(0)
      const stops = Array.from({ length: 7 }, (_, i) => ctx.suspend((i + 1) / 4))
      const rendered = ctx.startRendering()
      for (const [i, stop] of stops.entries()) {
        await stop
        schedule(i + 1)
        await ctx.resume()
      }
      const pcm = await rendered
      let error = 0, power = 0
      for (let ear = 0; ear < 2; ear++) {
        const reference = pcm.getChannelData(ear)
        const actual = pcm.getChannelData(ear + 2)
        power += rms(reference)
        error = Math.max(error, peak(actual.map((v, i) => v - reference[i])))
      }
      return { rate, error, panners, power }
    }
    const notes = []
    for (const rate of [44100, 48000]) notes.push(await compareNotes(rate))
    const power = (x, freq, rate) => {
      let a = 0, b = 0
      for (let i = 0; i < x.length; i++) {
        a += x[i] * Math.sin(i * 2 * Math.PI * freq / rate)
        b += x[i] * Math.cos(i * 2 * Math.PI * freq / rate)
      }
      return Math.hypot(a, b)
    }

    // The tap stops at 360 ms. A deliberate anti-phase input catches
    // accidental mono downmix. A correct freeze can still play it at 800 ms.
    async function note(rate, pitch, reverse, hold = true) {
      const ctx = new OfflineAudioContext(2, Math.round(rate * 1.05), rate)
      const nodes = audioNodes(ctx)
      const source = ctx.createBufferSource()
      source.buffer = ctx.createBuffer(2, Math.round(rate * 0.36), rate)
      const l = source.buffer.getChannelData(0)
      for (let i = 0; i < l.length; i++) l[i] = 0.08 * Math.sin(i * 2 * Math.PI * 440 / rate)
      source.buffer.getChannelData(1).set(l.map((v) => -v))
      const falls = nodes.gain(1)
      source.connect(falls)
      source.start()
      const clip = ctx.createBuffer(1, 5 * rate, rate)
      const player = createGrains(nodes, falls, ctx.destination, () => clip, {
        noise: clip,
        backwards() { throw Error('A live grain reversed the bundled recording') },
      })
      const s = {
        ...defaults, audioGrains: 70, audioGrainLive: 100, audioGrainFreeze: +hold, audioGrainHistory: 360,
        audioGrainSize: 140, audioSpread: 0, audioPitch: pitch, audioReverse: reverse, audioGrainBurst: 100,
      }
      player.update(s)
      if (reverse) await player.ready
      player.pulse(s, 0, 0.8, 0.125)
      await player.ready
      if (player.meter()?.state === 'unavailable') throw Error('Live capture unavailable')
      const pcm = await ctx.startRendering()
      player.close()
      const start = Math.round(rate * 0.8), end = start + Math.round(rate * 0.14)
      const a = pcm.getChannelData(0), b = pcm.getChannelData(1)
      const snippet = a.subarray(start, end)
      const hz = 440 * 2 ** (pitch / 12)
      return {
        snippet, rms: rms(snippet), pre: peak(a.subarray(0, start)), post: peak(a.subarray(end)),
        mono: peak(a.map((v, i) => v + b[i])), ratio: power(snippet, hz, rate) / power(snippet, 1.25 * hz, rate),
      }
    }
    const tones = []
    for (const rate of [32000, 44100, 48000, 96000]) {
      for (const pitch of [-12, 0, 12]) {
        const { snippet, ...report } = await note(rate, pitch, 0)
        const b = await note(rate, pitch, 100)
        const error = peak(snippet.map((v, i) => v - b.snippet[snippet.length - 1 - i]))
        tones.push({ rate, pitch, ...report, error })
      }
    }
    const released = (await note(48000, 0, 0, false)).rms

    // A three-tone input makes the resonator audible as well as the
    // change in playback speed. The same score must run on the recording
    // even when AudioWorklet is unavailable.
    async function melody(live) {
      const rate = 48000
      const s = { ...defaults, ...grainStudies[2].patch, audioGrainFreeze: 1, audioGrainHistory: 1000,
        audioSpread: 0, audioGrainSize: 260 }
      const line = [0, 7, 4, 2, 9, 7, 12, null, 11, 7, 4, 9, 2, 0, -5, null]
      const tick = 15 / s.audioTempo
      const ctx = new OfflineAudioContext(2, rate * 6.2, rate)
      if (!live) Object.defineProperty(ctx, 'audioWorklet', { value: undefined })
      const source = ctx.createBufferSource()
      const clip = ctx.createBuffer(1, rate, rate)
      const samples = clip.getChannelData(0)
      for (let i = 0; i < rate; i++) {
        const phase = 2 * Math.PI * s.audioRoot * i / rate
        samples[i] = 0.01 * (Math.sin(3 * phase) + Math.sin(4 * phase) + Math.sin(5 * phase))
      }
      source.buffer = clip
      source.start()
      const player = createGrains(audioNodes(ctx), source, ctx.destination, () => clip, {})
      player.update(s)
      await player.ready
      if (!live) {
        if (player.meter()?.state !== 'unavailable') throw Error('No indication of unavailable live capture')
        s.audioGrainLive = 0
        player.update(s)
        if (player.meter()) throw Error('Bypassed capture is still visible')
      }
      for (let i = 0; i < 32; i++) player.pulse(s, i, 1.1 + i * tick, tick)
      await player.ready
      const pcm = await ctx.startRendering()
      player.close()
      const x = pcm.getChannelData(0)
      return line.map((pitch, i) => {
        const at = Math.round((1.1 + i * 2 * tick) * rate)
        const note = x.subarray(at, at + 0.26 * rate)
        if (pitch == null) return { rest: peak(note) }
        const hz = 4 * s.audioRoot * 2 ** (pitch / 12)
        const other = Math.max(power(note, 0.75 * hz, rate), power(note, 1.25 * hz, rate))
        return { hz, rms: rms(note), ratio: power(note, hz, rate) / other }
      })
    }
    const tunes = [await melody(true), await melody(false)]

    // Two taps share the same graph. The first key's stale release must
    // not cancel the second, and no queued roll may start after key-up.
    async function pad(live) {
      const rate = 48000
      const ctx = new OfflineAudioContext(2, rate * 1.7, rate)
      const nodes = audioNodes(ctx)
      const source = ctx.createBufferSource()
      const clip = ctx.createBuffer(1, 2 * rate, rate)
      const samples = clip.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = 0.02 * Math.sin(i * 2 * Math.PI * 440 / rate)
      source.buffer = clip
      const falls = nodes.gain(1)
      source.connect(falls)
      source.start()
      const player = createGrains(nodes, falls, ctx.destination, () => clip, {})
      const s = {
        ...defaults, audioGrainLive: live, audioGrains: 56, audioPitch: 0, audioGrainSize: 460, audioGrainRise: 10, audioSpread: 0,
        audioGrainFreeze: 1, audioGrainHistory: 400, audioGrainRoll: 3, audioGrainStride: 1, audioTempo: 60,
      }
      player.update(s)
      await player.ready
      let stop
      const down = ctx.suspend(0.65).then(async () => {
        const old = player.hold(s, 7)
        stop = player.hold(s, 0)
        old()
        player.pulse(s, 4, 1.08, 0.25)
        await player.ready
        return ctx.resume()
      })
      const up = ctx.suspend(0.88).then(async () => {
        stop()
        player.pulse(s, 5, 1.33, 0.25)
        await player.ready
        return ctx.resume()
      })
      const [pcm] = await Promise.all([ctx.startRendering(), down, up])
      const x = pcm.getChannelData(0)
      player.close()
      return { live, before: peak(x.subarray(0, rate * 0.64)),
        held: rms(x.subarray(rate * 0.72, rate * 0.87)), after: peak(x.subarray(rate)) }
    }
    const pads = [await pad(0), await pad(100)]

    // A source change on one deck should keep the recording available
    // and release the previous live history. Feed a negative step after
    // the switch to distinguish a fresh capture from a revived freeze.
    async function changeSource() {
      const rate = 48000
      const ctx = new OfflineAudioContext(2, rate * 2.6, rate)
      const nodes = audioNodes(ctx)
      const source = ctx.createConstantSource()
      source.offset.setValueAtTime(0.1, 0).setValueAtTime(-0.2, 1.5)
      const clip = ctx.createBuffer(2, rate, rate)
      for (const i of [0, 1]) clip.getChannelData(i).fill(0.04)
      source.start()
      // The direct Falls path keeps playing during the bypass. Monitor it
      // separately on the right to verify what the capture head receives.
      const bus = ctx.createChannelMerger(2)
      const grainOut = nodes.gain(1)
      grainOut.connect(bus, 0, 0)
      source.connect(bus, 0, 1)
      bus.connect(ctx.destination)
      const player = createGrains(nodes, source, grainOut, () => clip, {})
      const status = []
      const s = {
        ...defaults, audioGrains: 70, audioGrainFreeze: 1, audioGrainHistory: 240, audioGrainSize: 80,
        audioSpread: 0, audioPitch: 0, audioGrainBurst: 100,
      }
      player.update(s)
      if (player.meter() || player.ready) throw Error('A recording-only scene started live capture')
      player.pulse(s, 0, 0.24, 0.125)
      const stages = [
        [0.36, 100, 0],
        [0.7, 100, 70, 0.86],
        [1.03, 0, 70, 1.24],
        // No more display updates after the release deadline until live
        // returns. The old freeze must still be gone.
        [1.12, 0, 70],
        [1.57, 100, 70, 1.95],
        [2.1, 50, 70, 2.35],
      ]
      const events = stages.map(([time, amount, level, attack]) => ctx.suspend(time).then(async () => {
        s.audioGrainLive = amount
        s.audioGrains = level
        player.update(s)
        if (attack) player.pulse(s, 0, attack, 0.125)
        if (!amount && player.meter()) throw Error('Bypassed history was still visible')
        await player.ready
        player.meter()
        await player.ready
        const meter = player.meter()
        status.push(meter?.seconds ?? null)
        return ctx.resume()
      }))
      const [pcm] = await Promise.all([ctx.startRendering(), ...events])
      player.close()
      const x = pcm.getChannelData(0)
      const steps = [0.28, 0.9, 1.28, 1.99, 2.39]
      const read = (track) => steps.map((time) => track[Math.round(time * rate)])
      return { status, direct: read(pcm.getChannelData(1)), out: read(x) }
    }
    const steps = await changeSource()

    async function render(patch, override = {}) {
      const rate = 48000, seconds = 3.8
      const ctx = new OfflineAudioContext(2, Math.round(rate * seconds), rate)
      const studio = createStudio(ctx)
      const s = { ...defaults, ...patch, audioResponse: 0, ...override }
      studio.update(14, 4, s, 0)
      await studio.ready
      for (let t = 0.04; t < seconds; t += 0.04) studio.schedule(t)
      await studio.ready
      const pcm = await ctx.startRendering()
      studio.close()
      const l = pcm.getChannelData(0), r = pcm.getChannelData(1)
      const mono = l.map((v, i) => (v + r[i]) * 0.5)
      const side = l.map((v, i) => (v - r[i]) * 0.5)
      return {
        peak: Math.max(peak(l), peak(r)), left: rms(l), right: rms(r), mono: rms(mono), side: rms(side),
        after: rms(mono.subarray(2 * rate)),
      }
    }

    // Solo the Grains channel with the direct Falls output muted. Include
    // full stereo mixes and independent silent controls for each signal path.
    const solo = { audioMixGrainsSolo: 1, audioMixFallsMute: 1 }
    const studies = []
    for (const { name, patch } of grainStudies) {
      studies.push({ name, isolated: await render(patch, solo), full: await render(patch) })
    }
    const s = grainStudies[0].patch
    const silent = await render(s, { ...solo, audioSpray: 0, audioRoar: 0, audioDrops: 0, audioField: 100, audioPad: 100 })
    const muted = await render(s, { ...solo, audioMixGrainsMute: 1 })
    const field = await render(s, { ...solo, audioGrainLive: 0, audioRoar: 0, audioSpray: 0, audioDrops: 0 })
    // Reverse A/B twice. The retiring side should retain its own held
    // slice. The common capture destination must stay attached throughout.
    const rate = 48000
    const ctx = new OfflineAudioContext(2, rate * 3, rate)
    const engine = new SoundMixer(ctx)
    const destination = engine.output
    const a = {
      ...defaults, ...solo, audioGrains: 60, audioRoar: 28, audioSpray: 16, audioDrops: 6,
      audioGrainLive: 100, audioGrainHistory: 320, audioGrainFreeze: 1, audioResponse: 0,
      audioTapeBLevel: -60, audioDensity: 22, audioSpread: 0,
      macroMap: [], routes: {}, flow: 14, freeze: 0,
    }
    const b = { ...a, audioGrainFreeze: 0, audioGrainHistory: 790, audioPitch: 7, audioReverse: 100 }
    const mix = {
      position: 0,
      get audioProgress() { return this.position },
      get side() { return this.reverse ? 'B' : 'A' },
      get reverse() { return this.position > 0.5 },
      shown: (side) => ({ settings: side === 'A' ? a : b }),
    }
    const states = []
    const times = [0, 0.5, 0.9, 1.25, 1.65, 2.05, 2.36, 2.65]
    const positions = [0, 0.82, 0.09, 0.88, 0.04, null, 0.04, 0.05]
    async function cue(i) {
      const position = positions[i]
      if (position == null) engine.silence()
      else {
        mix.position = position
        engine.update(14, 4, a, times[i], undefined, mix)
      }
      if (engine.output !== destination) throw Error('Grains replaced capture output')
      const end = times[i + 1] ?? 3
      for (let t = times[i] + 0.04; t < end; t += 0.04) engine.schedule(t)
      await engine.ready
      engine.grainMeter()
      await engine.ready
      const meter = engine.grainMeter()
      states.push([meter?.state ?? 'off', meter?.seconds ?? 0, peak(meter?.peaks ?? [])])
    }
    await cue(0)
    const events = times.slice(1).map((t, i) => ctx.suspend(t).then(async () => {
      await cue(i + 1)
      return ctx.resume()
    }))
    const [pcm] = await Promise.all([ctx.startRendering(), ...events])
    engine.close()
    const track = pcm.getChannelData(0)
    const passage = {
      states, peak: peak(track), quiet: peak(track.subarray(2.28 * rate, 2.35 * rate)),
      levels: [0.28, 0.68, 1.05, 1.43, 1.8, 2.57].map((t) => rms(track.subarray(t * rate, (t + 0.15) * rate))),
    }
    return { tones, released, studies, silent, muted, field, passage, pads, steps, tunes, notes }
  })
  for (const { rate, error, panners, power } of result.notes) {
    assert.equal(panners, 3, `expected reuse of three concurrent notes at ${rate} Hz`)
    assert.ok(power > 0.01 && error < 1e-6, JSON.stringify({ rate, error, power }))
  }
  console.log('Water grain renders', {
    tonePairs: result.tones.length,
    minMelodyRatio: Math.round(Math.min(...result.tunes.flatMap((tune) => tune.map((note) => note.ratio ?? Infinity)))),
    maxReverseError: Math.max(...result.tones.map((tone) => tone.error)),
    fullMixPeaksDB: result.studies.map(({ full }) => +(20 * Math.log10(full.peak)).toFixed(1)),
    padRMS: result.pads.map(({ held }) => +held.toFixed(4)),
    quietPeak: result.passage.quiet,
  })
  const expected = [0.04, 0.1, 0.04, -0.2, -0.16 * Math.SQRT1_2]
  assert.deepEqual(result.steps.status, [0, 0.24, null, null, 0, 0.24])
  for (const [i, level] of result.steps.out.entries()) {
    assert.ok(Math.abs(result.steps.direct[i] - (i < 3 ? 0.1 : -0.2)) < 1e-5)
    assert.ok(Math.abs(level - 0.91 * expected[i]) < 0.001, JSON.stringify(result.steps))
  }
  for (const tone of result.tones) {
    const message = JSON.stringify(tone)
    assert.ok(tone.rms > 0.02 && tone.rms < 0.05 && tone.ratio > 100, message)
    assert.ok(tone.pre === 0 && tone.post === 0 && tone.mono < 1e-6 && tone.error < 1e-6, message)
  }
  assert.equal(result.released, 0)
  for (const note of result.tunes.flat()) {
    if ('rest' in note) assert.equal(note.rest, 0)
    else assert.ok(note.rms > 0.01 && note.ratio > 15, JSON.stringify(note))
  }
  for (const pad of result.pads) assert.ok(pad.before === 0 && pad.held > 0.005 && pad.after < 1e-6, JSON.stringify(pad))
  for (const { name, isolated, full } of result.studies) for (const mix of [isolated, full]) {
    const message = `${name} ${JSON.stringify(mix)}`
    assert.ok(mix.peak > 0.005 && mix.peak < 0.55, message)
    assert.ok(mix.left > 0.001 && mix.right > 0.001 && mix.side > 0.0005, message)
    assert.ok(mix.mono > 0.0008 && mix.after > 0.0008, message)
  }
  assert.equal(result.silent.peak, 0)
  assert.equal(result.muted.peak, 0)
  assert.ok(result.field.peak > 0.005)
  const { states, levels, peak, quiet } = result.passage
  const detail = JSON.stringify(result.passage)
  assert.deepEqual(states.map((s) => s[0]), ['rolling', 'rolling', 'held', 'rolling', 'held', 'off', 'held', 'held'])
  for (const i of [2, 4, 6, 7]) {
    assert.equal(states[i][1], 0.32)
    assert.equal(states[i][2], states[2][2])
  }
  assert.ok(states[2][2] > 0.001 && states[3][1] > 0.7, detail)
  assert.ok(peak < 0.55 && quiet < 1e-6 && levels.every((v) => v > 0.001), detail)
}

export async function checkGrainPanel(page, mixer, read) {
  const click = (name) => mixer.getByRole('button', { name, exact: true }).click()
  // The real worklet and its meter are checked in the offline A/B pass.
  // Use a steady snapshot to exercise the UI without a running sound card.
  await mixer.evaluate((el) => {
    el.padEvents = []
    const mockVoice = event => {
      if (event.composedPath()[0]?.localName !== 'grain-studio') return
      // Supply the same per-rack reader a nested source receives in the app.
      el.removeEventListener('get-rack-audio', mockVoice, true)
      event.stopPropagation()
      const voice = {
        holdGrain: pitch => {
          el.padEvents.push(pitch)
          return () => el.padEvents.push('off')
        },
        grainMeter: () => ({ state: 'held', seconds: 0.75, peaks: new Float32Array(80).fill(0.12) }),
      }
      event.detail(() => voice)
    }
    el.addEventListener('get-rack-audio', mockVoice, true)
  })
  await mixer.locator('mix-strip[track="Grains"] .owner').click()
  const study = async (name) => {
    await mixer.getByRole('combobox', { name: 'Live waterfall studies preset' }).selectOption({ label: name })
    assert.equal(await mixer.getByRole('button',{name:'Apply Live waterfall studies preset'}).count(),0)
  }
  await study('Switchback')
  const studio = mixer.locator('grain-studio')
  assert.equal(await read('audioGrainLive'), 100)
  assert.equal(await read('audioReverse'), 100)
  assert.equal(await read('audioLevel'), 23)
  assert.equal(await mixer.evaluate((el) => el.audioState), 'off')
  const pad = studio.getByRole('button', { name: 'Play grain · +7 semitones' })
  assert.equal(await pad.isDisabled(), true)
  const freeze = studio.getByRole('switch', { name: 'Freeze capture' })
  await freeze.press('Space')
  assert.equal(await read('audioGrainFreeze'), 1)
  await mixer.evaluate((el) => { el.audioState = 'running' })
  // The waveform stops polling whenever it scrolls out of the rack.
  await studio.locator('grain-display').scrollIntoViewIfNeeded()
  await studio.getByText('Frozen', { exact: true }).waitFor()
  await pad.focus()
  await page.keyboard.down('Space')
  assert.equal(await pad.getAttribute('aria-pressed'), 'true')
  await freeze.focus()
  await page.keyboard.up('Space')
  assert.equal(await pad.getAttribute('aria-pressed'), 'false')
  await pad.click()
  await pad.focus()
  await page.keyboard.down('Enter')
  await mixer.evaluate((el) => { el.paused = true })
  await page.keyboard.up('Enter')
  assert.equal(await pad.isDisabled(), true)
  assert.deepEqual(await mixer.evaluate((el) => el.padEvents), [7, 'off', 7, 'off', 7, 'off'])
  await mixer.evaluate((el) => { el.paused = false })
  const waveform = studio.getByRole('img', { name: /Falls history/ })
  await waveform.click()
  assert.ok(Math.abs(await read('audioPlayhead') - 50) < 2)
  await studio.getByRole('slider', { name: 'Sample position' }).press('Home')
  assert.equal(await read('audioPlayhead'), 0)
  const resonance = studio.getByRole('slider', { name: 'Grain Q', exact: true })
  await resonance.press('End')
  assert.equal(await read('audioGrainQ'), 72)
  assert.ok(await resonance.evaluate((el) => el.matches(':focus')))
  const map = studio.getByRole('button', { name: 'Map LFO · Grain Q', exact: true })
  if (await map.count()) await map.click()
  const pink = studio.getByRole('button', { name: 'Sidechain · Grain Q', exact: true })
  await checkSidechain(pink, 'audioGrainQ')
  assert.equal(await read('audioGrainQ'), 72)
  await click('Skip spray')
  assert.equal((await read('chainLanes')).audioPlayhead, 12)
  assert.equal((await read('chainLanes')).sprayLight, 23)
  await click('Breathe mist')
  assert.equal((await read('chainLanes')).audioPlayhead, 12)
  assert.equal((await read('chainLanes')).mist, 22)
  await study('Frost tape')
  assert.equal(await read('audioGrainFreeze'), 1)
  assert.equal(await read('audioGrainFigure'), 3)
  assert.ok(await studio.evaluate((el) => el.scrollWidth <= el.clientWidth))
  await mixer.evaluate((el) => { el.audioState = 'off' })
  await studio.getByRole('slider', { name: 'Live waterfall' }).press('Home')
  assert.equal(await read('audioGrainLive'), 0)
  assert.equal(await waveform.count(), 0)
  await studio.getByText('Field recording', { exact: true }).waitFor()
  console.log('Grain capture, scrubbing, keyboard, patterns, sidechain choices and narrow mixer passed')
}
