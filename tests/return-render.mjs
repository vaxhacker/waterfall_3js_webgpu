import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Probe the actual native graph before any output guard. A limiter can
// change Mid even when the two signed corrections cancel perfectly.
export async function checkStereoImage(page) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import { stereoImage } from './packages/waterfall-core/src/audio/stereo-image'
        import { atAudioTime } from './packages/waterfall-core/src/sim/audio-nodes'
        window.image = source => stereoImage(source, (at, run) => atAudioTime(source.context, at, run))
      `,
    },
    bundle: true, minify: true, write: false, target: 'es2022',
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  for (const rate of [44100, 48000, 96000]) {
    const measured = await page.evaluate(async rate => {
      async function render(left, right, width, create = 0, trim = 1) {
        const ctx = new OfflineAudioContext(2, Math.ceil(rate / 20), rate)
        const source = ctx.createBufferSource()
        const signal = ctx.createBuffer(right === undefined ? 1 : 2, ctx.length, rate)
        signal.getChannelData(0)[0] = left
        if (right !== undefined) signal.getChannelData(1)[0] = right
        source.buffer = signal
        const image = window.image(source)
        image.output.connect(ctx.destination)
        image.update(width, create, trim)
        source.start()
        const buffer = await ctx.startRendering()
        image.close()
        return [buffer.getChannelData(0), buffer.getChannelData(1)]
      }
      let residual = 0, matrix = 0, side = 0
      for (const [l, r] of [[.125, 0], [0, .125], [.125, .125], [.125, -.125], [.125, undefined]]) {
        const mid = (l + (r ?? l)) / 2, difference = (l - (r ?? l)) / 2
        for (const width of [0, .5, 1, 1.375, 1.5, 2]) {
          const [a, b] = await render(l, r, width)
          matrix = Math.max(matrix, Math.abs(a[0] - mid - width * difference), Math.abs(b[0] - mid + width * difference))
          for (let i = 1; i < a.length; i++) matrix = Math.max(matrix, Math.abs(a[i]), Math.abs(b[i]))
        }
      }
      const [a, b] = await render(.125, undefined, 2, 1, .5)
      let first = -1
      for (let i = 0; i < a.length; i++) {
        residual = Math.max(residual, Math.abs((a[i] + b[i]) / 2 - (i ? 0 : .0625)))
        side = Math.max(side, Math.abs((a[i] - b[i]) / 2))
        if (first < 0 && Math.abs(a[i] - b[i]) > 1e-6) first = i
      }
      return { matrix, residual, side, first, far: a[Math.round(.0119 * rate)] }
    }, rate)
    assert.ok(measured.matrix < 1e-6 && measured.residual < 1e-6, JSON.stringify(measured))
    assert.equal(measured.first, Math.round(.0073 * rate))
    assert.ok(measured.side > .01 && measured.far < -.01, JSON.stringify(measured))
  }

  // Reverse a bypass while the first ramp is still in flight. The old
  // scheduled close must never detach the reactivated Side path.
  const ramp = await page.evaluate(async () => {
    const rate = 48000
    const ctx = new OfflineAudioContext(2, rate * .12, rate)
    const source = ctx.createBufferSource()
    source.buffer = ctx.createBuffer(2, ctx.length, rate)
    source.buffer.getChannelData(0).fill(.125)
    const image = window.image(source)
    image.output.connect(ctx.destination)
    image.update(2, 0, 1)
    source.start()
    const change = async (at, width) => {
      await ctx.suspend(at)
      image.update(width, 0, 1)
      await ctx.resume()
    }
    const changes = [change(.02, 1), change(.024, 2), change(.06, 1)]
    const [pcm] = await Promise.all([ctx.startRendering(), ...changes])
    image.close()
    image.close()
    const left = pcm.getChannelData(0), right = pcm.getChannelData(1)
    let jump = 0, index = 0, residual = 0
    for (let i = 1; i < pcm.length; i++) {
      if (Math.abs(left[i] - left[i - 1]) > jump) index = i
      jump = Math.max(jump, Math.abs(left[i] - left[i - 1]))
      residual = Math.max(residual, Math.abs(left[i] + right[i] - .125))
    }
    return { jump, index, around: Array.from(left.slice(index - 2, index + 2)),
      residual, reversing: left[1100], wide: left[2400], dry: left[4800] }
  })
  assert.ok(ramp.jump < .001 && ramp.residual < 1e-6, JSON.stringify(ramp))
  assert.ok(ramp.reversing > .125 && ramp.reversing < .1875, JSON.stringify(ramp))
  assert.equal(ramp.wide, .1875)
  assert.equal(ramp.dry, .125)
}

// Use the production-minified worklets, actual strip graph and a local
// two-channel response with one known reflection per ear.
export async function checkReturnRender(page) {
  await checkStereoImage(page)
  const { outputFiles } = await build({
    stdin: {
      contents: `
        import { audioNodes } from './packages/waterfall-core/src/sim/audio-nodes'
        import { createMixer } from './packages/waterfall-core/src/sim/mixer'
        import { tapeRack } from './packages/waterfall-core/src/sim/tape'
        import { audioDefaults as defaults } from './packages/waterfall-core/src/sim/audio-design'
        import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
        import { masterLimiter } from './packages/waterfall-core/src/sim/limiter'
        window.returns = { audioNodes, createMixer, tapeRack, defaults, SoundMixer, masterLimiter }
      `,
      resolveDir: process.cwd(),
    },
    target: 'es2022', minify: true, bundle: true, write: false,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const report = await page.evaluate(async () => {
    const { audioNodes, createMixer, tapeRack, defaults, SoundMixer, masterLimiter } = window.returns
    const peak = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
    const rate = 48000
    const at = 0.08 * rate
    const base = {
      ...defaults, audioTempo: 120, audioReturnEchoBeats: 4, audioReturnEchoMs: 0,
      audioReturnEchoLowCut: 0, audioReturnEchoHighCut: 15000, audioReturnEchoCross: 100,
      audioReturnEchoFeedback: 50, audioPredelay: 50,
      audioMixFallsTapeB: -60, audioMixFallsSolo: 1, audioMixFallsDry: -60, audioTapeALevel: 0, audioTapeBLevel: 0,
      audioMixFallsTapeA: 0, audioTapeAHeadBypass: 1, audioTapeBHeadBypass: 1,
    }
    async function render(patch, hz = 0, transitions = []) {
      const ctx = new OfflineAudioContext(4, rate, rate)
      const nodes = audioNodes(ctx)
      const sum = nodes.gain(1), onReturn = nodes.gain(1), eq = nodes.gain(1)
      sum.connect(eq)
      const capture = ctx.createChannelMerger(4)
      for (const [i, stream] of [eq, onReturn].entries()) {
        const split = ctx.createChannelSplitter(2)
        stream.connect(split)
        for (let ear = 0; ear < 2; ear++) split.connect(capture, ear, 2 * i + ear)
      }
      capture.connect(ctx.destination)
      const gorge = ctx.createBuffer(2, 2400, rate)
      for (const ear of [0, 1]) gorge.getChannelData(ear)[480 + ear * 240] = 1
      const rack = tapeRack(nodes, sum, eq, undefined, { gorge, rooms: new Map(), read: async () => gorge })
      const mixer = createMixer(nodes, sum, rack.b.input, eq, rack)
      rack.a.output.connect(onReturn)
      rack.b.output.connect(onReturn)
      const emitter = ctx.createBufferSource()
      const signal = ctx.createBuffer(2, rate, rate)
      emitter.buffer = signal
      const input = signal.getChannelData(0)
      if (hz) {
        for (let i = 0; i < rate; i++) input[i] = 0.12 * Math.sin(2 * Math.PI * i * hz / rate)
        signal.getChannelData(1).set(input.map(v => -v))
      } else input[at] = 0.3
      emitter.connect(mixer.inputs.Falls)
      emitter.start()
      const s = { ...base, ...patch }
      mixer.update(s)
      await Promise.all([mixer.ready, rack.ready])
      const changes = transitions.map(([time, values]) => ctx.suspend(time).then(async () => {
        Object.assign(s, values)
        mixer.update(s)
        await Promise.all([mixer.ready, rack.ready])
        return ctx.resume()
      }))
      const [pcm] = await Promise.all([ctx.startRendering(), ...changes])
      const tracks = [0, 1, 2, 3].map(i => pcm.getChannelData(i))
      const [l, r] = tracks
      const section = (from, to = from + 0.01) => tracks.map(x => peak(x.subarray(from * rate, to * rate)))
      const result = {
        peak: tracks.map(peak), onset: tracks.map(x => x.findIndex(v => Math.abs(v) > 1e-6) - at),
        first: section(0.33), second: section(0.58), third: section(0.83),
        tail: section(0.85, 1), antiphase: peak(l.map((v, i) => v + r[i])),
        jump: hz ? l.reduce((m, v, i) => Math.max(m, Math.abs(v - (l[i - 1] ?? 0))), 0) : 0,
      }
      mixer.close()
      rack.close()
      return result
    }
    const b = { audioMixFallsTapeA: -60, audioMixFallsTapeB: 0 }
    const bypass = { audioReturnEchoBypass: 1 }
    const parallel = {
      ...bypass, audioFxTapeAGlueMix: 100, audioFxTapeAGlueLookahead: 2,
      audioFxTapeAGlueThreshold: -56, audioFxTapeAGlueRatio: 10, audioFxTapeAGlueRange: 6,
      audioFxTapeAGlueAttack: 0.1, audioFxTapeAGlueHPF: 0,
    }
    const echoes = await render({ audioTapeALevel: 0 })
    const echoDeck = await render({ audioTapeAHeadBypass: 0 })
    const echoChanged = await render({ audioReturnEchoBeats: 2, audioReturnEchoMs: 51, audioReturnEchoFeedback: 0 })
    const reverb = await render({ ...b, audioTapeBLevel: 0 })
    const reverbDeck = await render({ ...b, audioTapeBHeadBypass: 0 })
    const reverbMuted = await render({ ...b, audioMixFallsMute: 1 })
    const closed = await render({ ...b, audioReturnReverbBypass: 1 })
    const off = await render(bypass)
    const neutral = await render({ ...bypass, audioFxTapeAEqEngine: 4, effectChains: { TapeA: ['EQ'] } })
    const normal = await render({ ...bypass, audioMixFallsDry: 0 })
    const glue = await render(parallel)
    const eq = await render({ ...bypass, audioTapeAMid: -6, audioTapeAMidHz: 1000 }, 1000)
    const muted = await render({ audioTapeAMute: 1 })
    const hot = await render({
      audioReturnEchoBeats: 0, audioReturnEchoMs: 0, audioReturnEchoCross: 0,
      audioReturnEchoFeedback: 88, audioReturnEchoHighCut: 18000,
    }, 200)
    const bright = await render({ audioReturnEchoCross: 0, audioReturnEchoFeedback: 0 }, 5000)
    const dull = await render({
      audioReturnEchoCross: 0, audioReturnEchoFeedback: 0, audioReturnEchoHighCut: 550,
    }, 5000)
    const isolated = await render({ audioTapeBSolo: 1 })
    const switched = await render({ audioReturnEchoCross: 0, audioReturnEchoFeedback: 0,
      audioTapeATubePre: 0, audioTapeATubePost: 0, audioTapeASaturation: 0 }, 220, [
      [0.39, { audioReturnEchoBeats: 2 }], [0.394, { audioReturnEchoBeats: 3 }],
      [0.398, { audioReturnEchoBeats: 5 }], [0.49, { audioTapeAHeadBypass: 0 }],
      [0.61, { audioTapeAHeadBypass: 1 }], [0.7, bypass], [0.89, bypass],
    ])
    // Enable Echo on an open send, mute long enough to retire its delay,
    // then unmute. At .2 s the 221 Hz input is close to its positive peak.
    // A fader ramp alone is over before either stored edge reaches the head.
    const reopened = await render({ ...bypass, audioReturnEchoBeats: 0, audioReturnEchoMs: 80,
      audioReturnEchoCross: 0, audioReturnEchoFeedback: 0 }, 221, [
      [0.2, { audioReturnEchoBypass: 0 }], [0.42, { audioTapeAMute: 1 }],
      [0.59, {}], [0.68, { audioTapeAMute: 0 }],
    ])
    async function limit(bypass) {
      const ctx = new OfflineAudioContext(2, rate, rate)
      const src = ctx.createBufferSource()
      const buffer = ctx.createBuffer(2, rate, rate)
      src.buffer = buffer
      const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
      for (let i = 0; i < rate; i++) {
        l[i] = i === at ? 0.75 : i > at ? 0.07 : 0
        r[i] = -0.5 * l[i]
      }
      const stage = masterLimiter(src, ctx.destination)
      const s = { ...defaults, audioLimiterBypass: 0, audioLimiterCeiling: -18, audioLimiterGain: 6 }
      stage.update(s)
      await stage.ready
      if (stage.meter?.state !== 'active') throw Error('No limiter worklet')
      src.start()
      const edits = bypass ? [0.25, 0.6].map(time => ctx.suspend(time).then(() => {
        s.audioLimiterBypass = 1
        stage.update(s)
        return ctx.resume()
      })) : []
      const [pcm] = await Promise.all([ctx.startRendering(), ...edits])
      const left = pcm.getChannelData(0), right = pcm.getChannelData(1)
      const result = {
        peak: peak(left), onset: left.findIndex(x => x !== 0) - at,
        stereoError: peak(left.map((x, i) => x + 2 * right[i])), end: left.at(-1),
        maxJump: left.subarray(rate * 0.22).reduce((m, x, i, input) =>
          Math.max(m, Math.abs(x - (input[i - 1] ?? x))), 0),
      }
      stage.close()
      return result
    }
    const ctx = new OfflineAudioContext(2, rate, rate)
    const engine = new SoundMixer(ctx)
    const from = {
      ...defaults, macroMap: [], routes: {}, audioResponse: 0, audioLevel: 95, audioPad: 100, audioMixDroneSolo: 1,
      audioTapeBLevel: -60, audioGlueMix: 54, audioGlueLookahead: 2, audioLimiterBypass: 0,
      audioLimiterCeiling: -26, audioLimiterGain: 12,
    }
    const to = {
      ...from, audioMixDroneDry: -60, audioMixDroneTapeB: -60, audioMixDroneTapeA: 0,
      audioTapeAHeadBypass: 1, audioReturnEchoBeats: 1, audioTempo: 160,
      audioLimiterOversample: 2, audioLimiterAlgorithm: 1, audioLimiterKnee: 3, audioLimiterHold: 20,
    }
    const output = engine.output, key = engine.keyTap, tap = engine.exportSource
    engine.update(1, 1, from, 0)
    await engine.ready
    const changes = [0.29, 0.57, 0.74].map((time, i) => ctx.suspend(time).then(async () => {
      if (!i) engine.jump(from, to)
      if (i === 2) engine.silence()
      else engine.update(1, 1, i === 1 ? {
        ...to, audioLimiterAlgorithm: 3, audioLimiterLevel: -5, audioLimiterEnhance: 65,
      } : to, time)
      await engine.ready
      if (!tap || engine.exportSource !== tap) throw Error('Unstable audio export tap')
      if (engine.output !== output || engine.keyTap !== key) throw Error('Unstable capture or Mix detector')
      return ctx.resume()
    }))
    const [pcm] = await Promise.all([ctx.startRendering(), ...changes])
    const signal = pcm.getChannelData(0)
    const passage = {
      peak: peak(signal), before: peak(signal.subarray(rate * 0.14, rate * 0.27)),
      after: peak(signal.subarray(rate * 0.58, rate * 0.73)), muted: peak(signal.subarray(rate * 0.96)),
    }
    engine.close()
    return { hot, neutral, bright, dull, echoes, echoDeck, echoChanged, reverb, reverbDeck, reverbMuted, closed, off, normal,
      glue, eq, muted, isolated, switched, reopened, limited: await limit(false), released: await limit(true), passage }
  })
  const { echoes, echoDeck, echoChanged, reverb, reverbDeck, normal, glue, eq, switched, limited, released, passage } = report
  const detail = JSON.stringify(report)
  for (const item of [report.off, report.neutral, report.closed, report.muted, report.isolated, report.reverbMuted]) {
    assert.deepEqual(item.peak, [0, 0, 0, 0], detail)
  }
  assert.ok(report.hot.peak.every(v => Number.isFinite(v) && v < 1) && report.hot.tail[0] > 0.3, detail)
  assert.ok(report.bright.tail[0] > 0.1 && report.dull.tail[0] < 0.003, detail)
  assert.equal(normal.onset[0], 0)
  assert.ok(Math.abs(normal.peak[0] - 0.3) < 1e-6, detail)
  assert.ok(Math.abs(echoes.onset[0] - 12000) <= 1, detail)
  assert.ok(Math.abs(echoes.onset[1] - 24000) <= 1, detail)
  assert.ok(echoes.first[0] > 0.1 && !echoes.first[1] && echoes.second[1] > 0.03 &&
    echoes.second[0] < 1e-7 && echoes.third[0] > 0.01 && echoes.third[1] < 1e-7, detail)
  assert.ok(Math.abs(echoes.first[2] / echoes.first[0] - 1) < 1e-6, detail)
  assert.ok(Math.abs(echoChanged.onset[0] - 8448) <= 1 && echoChanged.second[1] < 1e-7, detail)
  assert.ok(echoDeck.onset[0] >= 12000 && echoDeck.peak[0] > 0.005, detail)
  assert.ok(Math.abs(reverb.onset[0] - 2880) <= 1 && reverb.peak[0] > 1e-4, detail)
  assert.ok(Math.abs(reverb.peak[2] / reverb.peak[0] - 1) < 1e-6, detail)
  assert.ok(reverbDeck.onset[0] >= 2880 && reverbDeck.peak[0] > 1e-4, detail)
  assert.equal(glue.onset[0], 480, detail)
  assert.ok(Math.abs(glue.peak[0] / normal.peak[0] - 10 ** (-6 / 20)) < 0.001, detail)
  assert.ok(Math.abs(eq.tail[0] - 0.12 * 10 ** (-6 / 20)) < 0.0002 && eq.antiphase < 1e-6, detail)
  assert.ok(switched.jump < 0.008 && switched.tail[0] < 0.00001 && switched.antiphase < 0.0001, detail)
  const { reopened } = report
  assert.ok(reopened.jump < 0.006 && reopened.first[0] > 0.11 && reopened.second[0] < 1e-6 &&
    reopened.tail[0] > 0.11 && reopened.antiphase < 1e-6, JSON.stringify(reopened))
  // The limiter looks 1.5 ms ahead.
  assert.equal(limited.onset, 72)
  assert.ok(Math.abs(limited.peak - 10 ** (-18 / 20)) < 1e-6 && limited.stereoError < 1e-7, detail)
  assert.ok(Math.abs(released.end - 0.07) < 1e-7 && released.maxJump < 0.0005, detail)
  assert.ok(passage.peak <= 10 ** (-26 / 20) + 1e-6 &&
    passage.before > 0.01 && passage.after > 0.005 && passage.muted < 0.0001, detail)
  console.log('Wet return onset frames', echoes.onset[0], reverb.onset[0], 'parallel Glue', glue.onset[0],
    'limiter', limited.peak, 'transition', passage)
}
