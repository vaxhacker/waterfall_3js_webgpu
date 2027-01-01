import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Hold the input and requested loudness in the same ratio as the deck
// fader. A second pass drops the level while a repeat is still in flight.
export async function checkMasterColorLevel(page) {
  const levels = await page.evaluate(async () => {
    const { defaults, createInsert, localPatch } = window.rackTest
    const rate = 48000
    const settings = {
      ...defaults, audioTempo: 120, ...localPatch('Master', {
        audioDottedMix: 100, audioTrailMix: 100, audioPrismMix: 100, audioFlightPattern: 65535,
        audioFlightMix: 100, audioFlightEcho: 100, audioBurnMix: 100, audioPeakCeiling: -18,
      }),
    }
    async function render(effect, volume, drop) {
      const ctx = new OfflineAudioContext(2, rate, rate)
      const src = ctx.createBufferSource()
      src.buffer = ctx.createBuffer(2, rate, rate)
      for (const ear of [0, 1]) {
        const input = src.buffer.getChannelData(ear)
        const amp = volume * (ear ? -.22 : .45)
        for (let i = 0; i < rate * .06; i++) input[i] = amp * Math.sin(2 * Math.PI * 800 * i / rate)
      }
      const rack = createInsert('Master', src, ctx.destination)
      const update = level => rack.updateMaster(settings, [effect], false, undefined, level)
      update(volume)
      await rack.ready
      if (!rack.processing) throw Error(effect + ' did not activate')
      src.start()
      const edit = drop && ctx.suspend(.09).then(() => {
        update(.1)
        return ctx.resume()
      })
      const [pcm] = await Promise.all([ctx.startRendering(), edit])
      rack.close()
      return [pcm.getChannelData(0), pcm.getChannelData(1)]
    }
    const results = []
    for (const name of ['Drive', 'Wavefolder', 'TURBULENCE', 'Spectrum', 'Dotted', 'Trails', 'Peak']) {
      const tail = name !== 'Drive' && name !== 'Wavefolder' && name !== 'Peak'
      const reference = await render(name, 1, false)
      const test = await render(name, tail ? 1 : name === 'Peak' ? 2 : .1, tail)
      for (const ear of [0, 1]) {
        let peak = 0, error = 0
        for (let i = tail ? Math.round(rate * .34) : 0; i < rate; i++) {
          const sample = test[ear][i]
          peak = Math.max(peak, Math.abs(sample))
          error = Math.max(error, Math.abs(sample - .1 * reference[ear][i]))
        }
        results.push({ name, ear, peak, error })
      }
    }
    return results
  })
  for (const result of levels) {
    const info = JSON.stringify(result)
    assert.ok(result.peak > 1e-6, info)
    if (result.name === 'Peak') assert.ok(result.peak <= 10 ** (-18 / 20) + 1e-6, info)
    else assert.ok(result.error < 1e-5, info)
  }
  return levels
}

// Compare the minified mixer to an independent, explicitly connected series
// of the real processors. The reference never asks the mixer for its order.
export async function checkEffectChains(page) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import { audioDefaults as defaults } from './packages/waterfall-core/src/sim/audio-design'
        import { audioNodes } from './packages/waterfall-core/src/sim/audio-nodes'
        import { mixTiming } from './packages/waterfall-core/src/sim/audio-timing'
        import { createMixer, mixerBuses } from './packages/waterfall-core/src/sim/mixer'
        import { tapeRack, tapeStage } from './packages/waterfall-core/src/sim/tape'
        import { tapePatch } from './packages/waterfall-core/src/sim/tape-design'
        import { createEqualizer } from './packages/waterfall-core/src/sim/equalizer'
        import { glueInsert } from './packages/waterfall-core/src/sim/bus-glue'
        import { masterConverter } from './packages/waterfall-core/src/sim/converter'
        import { createInsert } from './packages/waterfall-core/src/sim/insert'
        import { localPatch, channelIds } from './packages/waterfall-core/src/sim/insert-design'
        import { sceneMask, usesSplitDetector } from './packages/waterfall-core/src/sim/scene-signals'
        import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
        window.rackTest = { defaults, audioNodes, mixTiming, createMixer, mixerBuses, tapeRack, tapeStage,
          tapePatch, createEqualizer, glueInsert, masterConverter, createInsert, localPatch, channelIds,
          sceneMask, usesSplitDetector, SoundMixer }
      `,
    },
    target: 'es2022', minify: true, bundle: true, write: false,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  await checkMasterColorLevel(page)
  const report = await page.evaluate(async () => {
    const { defaults, audioNodes, mixTiming, createMixer, mixerBuses, tapeRack, tapeStage,
      tapePatch, createEqualizer, glueInsert, masterConverter, createInsert, localPatch, channelIds,
      sceneMask, usesSplitDetector, SoundMixer } = window.rackTest
    const rate = 48000
    const peak = x => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
    const rms = x => Math.sqrt(x.reduce((m, v) => m + v * v, 0) / x.length)
    const delta = (x, y) => x.map((v, i) => v - y[i])
    const permutations = a => a.length === 1 ? [a] :
      a.flatMap(k => permutations(a.filter(other => k !== other)).map(tail => [k, ...tail]))
    const effects = ['Tape', 'EQ', 'Glue']
    const master = [...effects, 'Converter']
    const head = { Wow: 0, Flutter: 0, TubePre: 10, Saturation: 83, Bump: 1.4 }
    const patch = {
      ...tapePatch('Tape', head), audioEqCHz: 820, audioEqCQ: 1, audioEqCGain: 12, audioEqTrim: -2,
      audioGlueMix: 100, audioGlueThreshold: -32, audioGlueRatio: 7, audioGlueHPF: 0,
      audioGlueAttack: 1, audioGlueRelease: 80, audioGlueRange: 30, audioGlueLookahead: 1,
    }
    const base = {
      ...defaults, ...tapePatch('TapeA', head), ...tapePatch('TapeB', head),
      audioReturnEchoBypass: 1, audioReturnReverbBypass: 1, audioTapeAHeadBypass: 0, audioTapeBHeadBypass: 0,
      audioTapeALevel: 0, audioTapeBLevel: 0, audioConverterBypass: 0, audioConverterClock: 1,
      audioConverterQuantizer: 1, audioConverterBits: 6, audioConverterDither: 0, audioConverterMix: 100,
    }

    // Check both retirement messages and port closure, including worklets
    // detached by a live edit before the graph itself is closed.
    const Native = window.AudioWorkletNode
    const live = new Set()
    let created = 0
    window.AudioWorkletNode = new Proxy(Native, {
      construct(Type, args) {
        const node = new Type(...args)
        const port = node.port
        const post = port.postMessage.bind(port), close = port.close.bind(port)
        let stopped = false
        live.add(node)
        created++
        port.postMessage = (...args) => {
          if (args[0] === 'close') stopped = true
          return post(...args)
        }
        port.close = () => {
          if (stopped) live.delete(node)
          close()
        }
        return node
      },
    })
    function reference(ctx, input, output, id, order) {
      let source = input
      const stages = []
      const s = { ...base, ...patch }
      for (const effect of order) {
        if (effect === 'EQ') {
          const eq = createEqualizer(ctx, 'audio')
          eq.update(s)
          source.connect(eq.input)
          source = eq.output
          stages.push({ close: eq.disconnect })
          continue
        }
        const next = ctx.createGain()
        if (effect === 'Tape') {
          const lane = id === 'TapeA' || id === 'TapeB' ? id : 'Tape'
          if (lane === 'Tape') source.connect(next)
          const stage = tapeStage(source, next, lane)
          stage.update(s, 100)
          stages.push(stage)
        } else {
          const stage = effect === 'Glue' ? glueInsert(source, next) : masterConverter(source, next)
          stage.update(s)
          stages.push(stage)
        }
        source = next
      }
      source.connect(output)
      return {
        ready: Promise.all(stages.map(x => x.ready)),
        close() { for (const stage of stages.reverse()) stage.close() },
      }
    }

    let renders = 0, error = 0, separation = 1
    async function compare(id, order) {
      const ctx = new OfflineAudioContext(4, rate / 4, rate)
      const nodes = audioNodes(ctx)
      const actual = nodes.gain(1), expected = nodes.gain(1)
      const capture = ctx.createChannelMerger(4)
      for (const [n, tap] of [actual, expected].entries()) {
        const split = tap.connect(ctx.createChannelSplitter(2))
        for (const ear of [0, 1]) split.connect(capture, ear, n * 2 + ear)
      }
      capture.connect(ctx.destination)
      const source = ctx.createBufferSource()
      const signal = ctx.createBuffer(2, ctx.length, rate)
      source.buffer = signal
      const l = signal.getChannelData(0), r = signal.getChannelData(1)
      for (let i = 0; i < ctx.length; i++) {
        const t = i * Math.PI * 2 / rate
        l[i] = (0.17 + 0.12 * Math.sin(7 * t)) * Math.sin(820 * t) + 0.08 * Math.sin(147 * t)
        r[i] = -0.6 * l[i] + 0.08 * Math.sin(3900 * t)
      }
      const aux = id === 'TapeA' || id === 'TapeB'
      const strip = aux || id === 'Master' ? 'Falls' : id
      const s = {
        ...base, ...localPatch(id, patch), effectChains: { [id]: order },
        [`audioMix${strip}Solo`]: 1,
        [`audioMix${strip}Dry`]: aux ? -60 : 0,
        [`audioMix${strip}TapeA`]: id === 'TapeA' ? 0 : -60,
        [`audioMix${strip}TapeB`]: id === 'TapeB' ? 0 : -60,
      }
      const rack = id !== 'Master' && tapeRack(nodes, actual)
      const unit = rack ? createMixer(nodes, actual, rack.b.input, actual, rack) : createInsert(id, source, actual)
      if (rack) source.connect(unit.inputs[strip])
      unit.update(s)
      const check = reference(ctx, source, expected, id, order)
      await Promise.all([unit.ready, rack?.ready, check.ready])
      source.start()
      const pcm = await ctx.startRendering()
      for (const ear of [0, 1]) {
        const x = pcm.getChannelData(ear), y = pcm.getChannelData(ear + 2)
        const diff = peak(delta(x, y))
        if (!(diff < 1e-5 && rms(y) > 0.001)) throw Error([id, order, ear, diff, rms(y)].join(' '))
        error = Math.max(error, diff)
      }
      unit.close()
      if (rack) rack.close()
      check.close()
      if (live.size) throw Error(`Open worklet after ${id} ${order}`)
      renders++
      return pcm.getChannelData(0).slice(-2048)
    }
    async function allOrders(id) {
      const results = []
      for (const order of permutations(id === 'Master' ? master : effects)) {
        const x = await compare(id, order)
        for (const y of results) separation = Math.min(separation, rms(delta(x, y)))
        results.push(x)
      }
    }

    const sent = { ...base, audioMixFallsSolo: 1, audioMixFallsTapeA: 0, audioMixFallsTapeB: 0 }
    const dirty = {
      ...sent, ...localPatch('Falls', patch), audioFxFallsTapeHiss: 100, audioFxFallsGlueLookahead: 2,
      audioFxTapeAGlueMix: 100, audioFxTapeBGlueMix: 100, audioFxTapeBGlueLookahead: 2,
      audioTapeAMid: -6, audioTapeBMid: 5, audioTapeAHiss: 100, audioTapeBHiss: 100,
    }
    const removed = { Falls: [], TapeA: [], TapeB: [] }
    const bypassed = {
      ...dirty, audioMixFallsBypass: 1, audioFxFallsTapeBypass: 1, audioFxFallsGlueBypass: 1,
      audioTapeAHeadBypass: 1, audioTapeBHeadBypass: 1, audioTapeABypass: 1, audioTapeBBypass: 1,
      audioFxTapeAGlueBypass: 1, audioFxTapeBGlueBypass: 1,
    }
    async function strip(settings, edits = [], unsupported = false) {
      const ctx = new OfflineAudioContext(2, rate / 2, rate)
      if (unsupported) ctx.audioWorklet.addModule = async () => { throw Error('No worklet support') }
      const nodes = audioNodes(ctx)
      const sum = nodes.gain(1)
      sum.connect(ctx.destination)
      const gorge = ctx.createBuffer(2, 2400, rate)
      for (const ear of [0, 1]) gorge.getChannelData(ear)[480] = 1
      const rack = tapeRack(nodes, sum, undefined, undefined, { gorge, rooms: new Map(), read: async () => gorge })
      const desk = createMixer(nodes, sum, rack.b.input, sum, rack)
      const source = ctx.createBufferSource()
      const signal = ctx.createBuffer(2, ctx.length, rate)
      const at = 0.08 * rate
      const l = signal.getChannelData(0)
      if (edits.length) l.fill(0.25)
      else l[at] = 0.25
      signal.getChannelData(1).set(l.map(x => -x))
      const input = l.slice()
      source.buffer = signal
      source.connect(desk.inputs.Falls)
      source.start()
      const s = { ...settings }
      const start = created
      let maxActive = 0
      async function apply(chain) {
        if (chain) s.effectChains = chain
        desk.update(s)
        await Promise.all([desk.ready, rack.ready])
        maxActive = Math.max(maxActive, live.size)
      }
      await apply()
      const jobs = edits.map(([time, chain]) => ctx.suspend(time).then(async () => {
        await apply(chain)
        return ctx.resume()
      }))
      const [pcm] = await Promise.all([ctx.startRendering(), ...jobs])
      const x = pcm.getChannelData(0), y = pcm.getChannelData(1)
      const result = {
        peak: peak(x), onset: x.findIndex(v => Math.abs(v) > 1e-6) - at, level: peak(y),
        dry: peak(delta(x, input)), tail: peak(delta(x, input).subarray(rate * 0.4)),
        stereo: peak(x.map((v, i) => v + y[i])),
        created: created - start, maxActive, active: live.size, timing: desk.timing,
      }
      desk.close()
      rack.close()
      return result
    }
    async function checkStrips() {
      const clean = await strip({ ...dirty, effectChains: removed })
      const bypass = await strip(bypassed)
      const muted = await strip({ ...dirty, audioMixFallsMute: 1 })
      const solo = await strip({ ...dirty, audioMixFallsSolo: 0, audioMixDroneSolo: 1, audioMixDroneTapeB: -60 })
      const missing = await strip({
        ...dirty, effectChains: { ...removed, TapeA: ['Glue'] }, audioFxTapeAGlueSource: 1,
      })
      const unavailable = await strip({
        ...dirty, effectChains: { ...removed, TapeA: ['Tape'], TapeB: ['Glue'] }, audioFxTapeBGlueLookahead: 0,
      }, [], true)
      const aligned = await strip({
        ...dirty, effectChains: { ...removed, TapeA: ['Glue', 'EQ'] },
        audioMixDroneSolo: 1, audioFxDroneGlueMix: 100, audioFxDroneGlueLookahead: 1,
        audioFxTapeAGlueRatio: 1, audioFxTapeAGlueLookahead: 2, audioTapeAMid: 0, audioFxTapeAEqTrim: -6,
      })
      const root = { ...dirty, effectChains: removed, audioMixFallsDry: -60 }
      const echo = await strip({
        ...root, audioReturnEchoBypass: 0, audioTempo: 120, audioReturnEchoBeats: 4, audioReturnEchoMs: 0,
      })
      const reverb = await strip({ ...root, audioReturnReverbBypass: 0, audioPredelay: 50 })
      const edits = [[0.10, ['EQ', 'Tape', 'Glue']], [0.104, ['Glue', 'Tape', 'EQ']],
        [0.148, ['Glue', 'EQ', 'Tape']], [0.154, ['Tape']], [0.21, ['EQ', 'Glue']], [0.29, []]]
        .map(([time, order]) => [time, { Falls: order, TapeA: order, TapeB: order }])
      const neutral = await strip({ ...bypassed, audioFxFallsGlueBypass: 0, audioFxFallsGlueRatio: 1,
        effectChains: removed }, edits)
      const switched = await strip(dirty, edits)
      return { clean, bypass, muted, solo, missing, unavailable, aligned, echo, reverb, neutral, switched }
    }


    const scene = {
      ...defaults, audioMixCarrierSolo: 1, audioMixCarrierTapeB: -60, audioCarrier: 100, audioCarrierHz: 375,
      audioLevel: 71, audioResponse: 0, audioArea: 0, macroMap: [], routes: {},
    }
    async function bus(order, bypass = false, inject = false, settings = {}) {
      const ctx = new OfflineAudioContext(2, rate / 2, rate)
      const engine = new SoundMixer(ctx)
      const s = {
        ...base, ...scene, ...patch, audioTapeHiss: 100, audioEqCHz: 375,
        audioConverterBypass: 0, audioConverterDither: 100,
        ...settings, ...(order ? { effectChains: { Master: order } } : {}),
      }
      if (bypass) Object.assign(s, {
        audioTapeBypass: 1, audioEqBypass: 1, audioGlueBypass: 1, audioConverterBypass: 1,
      })
      // 0.16 quantizes to zero at two bits. Glue makeup first produces
      // 0.5, which the pinned limiter must catch at the capture output.
      if (inject) {
        const source = ctx.createConstantSource()
        source.offset.value = 0.16
        source.connect(engine.keyTap)
        source.start()
        Object.assign(s, {
          audioLevel: 0, audioGlueRatio: 1, audioGlueMakeup: 6, audioConverterClock: 1, audioConverterQuantizer: 1,
          audioConverterBits: 2, audioConverterDrive: 0, audioConverterTrim: 0, audioConverterDither: 0,
          audioConverterMix: 100, audioLimiterBypass: 0, audioLimiterGain: 0, audioLimiterCeiling: -18,
        })
      }
      const start = created
      engine.update(1, 1, s, 0)
      await engine.ready
      const wait = engine.timing.master
      const samples = (await ctx.startRendering()).getChannelData(0)
      engine.close()
      return { samples, wait, count: created - start }
    }
    async function checkMaster() {
      const implicit = await bus(), explicit = await bus(master)
      const clean = await bus([]), bypass = await bus(master, true)
      const behind = await bus(['Glue', 'Tape', 'EQ', 'Converter'], false, false, { audioGlueBypass: 1 })
      const without = await bus(['Tape', 'EQ', 'Converter'])
      const first = await bus(['Glue', 'Converter'], false, true)
      const last = await bus(['Converter', 'Glue'], false, true)
      return {
        legacy: peak(delta(implicit.samples, explicit.samples)), removed: peak(delta(clean.samples, bypass.samples)),
        inactive: peak(delta(behind.samples, without.samples)),
        difference: rms(delta(clean.samples, implicit.samples)), idleCount: clean.count + bypass.count,
        waits: [implicit.wait, explicit.wait, clean.wait, bypass.wait],
        limited: first.samples.at(-1), zero: last.samples.at(-1),
      }
    }

    async function moveMaster() {
      const ctx = new OfflineAudioContext(2, rate * 1.4, rate)
      const engine = new SoundMixer(ctx)
      let s = {
        ...scene, audioEqTrim: -6, audioGlueMix: 100, audioGlueRatio: 1, audioGlueMakeup: 6,
        audioFxCarrierGlueMix: 100, audioFxCarrierGlueRatio: 1, audioFxCarrierGlueLookahead: 2,
      }
      engine.update(1, 1, s, 0)
      await engine.ready
      const cue = engine.insert('Carrier')
      const output = engine.output, key = engine.keyTap
      const readers = [engine.eqScope.open(true), engine.eqScope.open(false)]
      function measure() {
        return readers.map(reader => {
          const left = new Float32Array(2048)
          return reader.read(undefined, left) ? rms(left) : -1
        })
      }
      const steady = [], taps = []
      const edits = [
        [0.5, { Master: master, Carrier: effects }],
        [0.6, { Master: ['Glue', 'EQ'], Carrier: effects }],
        [0.9, { Master: [], Carrier: effects }],
        [1.0, { Master: [], Carrier: [] }],
      ].map(([time, effectChains]) => ctx.suspend(time).then(async () => {
        taps.push(measure())
        const next = { ...s, effectChains }
        engine.jump(s, next)
        engine.update(1, 1, next, time)
        await engine.ready
        s = next
        steady.push(engine.insert('Carrier') === cue)
        if (key !== engine.keyTap || output !== engine.output) throw Error('Master replaced a stable tap')
        return ctx.resume()
      }))
      const overlap = []
      for (const time of [1.10, 1.3]) {
        edits.push(ctx.suspend(time).then(() => {
          engine.update(1, 1, s, time)
          overlap.push(engine.timing.sources)
          return ctx.resume()
        }))
      }
      const [pcm] = await Promise.all([ctx.startRendering(), ...edits])
      const samples = pcm.getChannelData(0).subarray(rate * 0.5, rate)
      const jump = samples.reduce((m, x, i) => Math.max(m, Math.abs(x - (samples[i - 1] ?? x))), 0)
      for (const tap of readers) tap.close()
      engine.close()
      return { taps, steady, jump, overlap }
    }
    async function retire(bypass) {
      const ctx = new OfflineAudioContext(2, rate / 2, rate)
      const src = ctx.createConstantSource()
      src.offset.value = 0.125
      src.start()
      const rack = createInsert('Master', src, ctx.destination)
      const count = created
      rack.update({ ...base, ...patch })
      const loading = rack.ready
      if (!bypass) rack.update({ ...base, ...patch, effectChains: { Master: [] } })
      await loading
      const off = bypass && ctx.suspend(0.12).then(() => {
        rack.update({
          ...base, ...patch, audioTapeBypass: 1, audioEqBypass: 1, audioGlueBypass: 1, audioConverterBypass: 1,
        })
        return ctx.resume()
      })
      const [pcm] = await Promise.all([ctx.startRendering(), off])
      const x = pcm.getChannelData(0).subarray(bypass ? 0.4 * rate : 0)
      const active = live.size
      rack.close()
      return { created: created - count, active, error: peak(x.map(v => v - 0.125)) }
    }
    for (const id of [...channelIds, 'Master']) {
      const disabled = {
        ...localPatch(id, { audioGlueMix: 100, audioGlueSource: 2, audioGlueLookahead: 2 }),
        effectChains: { [id]: [] }, chainLanes: {}, routes: {},
      }
      const timing = mixTiming(disabled)
      const sceneKey = { ...disabled, ...localPatch(id, { audioGlueSource: 5 }) }
      if (usesSplitDetector(disabled) || sceneMask(sceneKey) || timing.sources || timing.returns)
        throw Error(`Removed Glue still armed on ${id}`)
    }

    try {
      for (const id of ['Falls', 'TapeA', 'TapeB', 'Master']) await allOrders(id)
      for (const { id } of mixerBuses) if (id !== 'Falls') await compare(id, ['Glue', 'EQ', 'Tape'])
      const strips = await checkStrips()
      const bus = await checkMaster(), moved = await moveMaster()
      const cancelled = await retire(false), bypassed = await retire(true)
      return { renders, error, separation, created, live: live.size, strips, bus, moved, cancelled, bypassed }
    } finally {
      window.AudioWorkletNode = Native
      delete window.rackTest
    }
  })
  assert.ok(report.error < 1e-5 && report.separation > 1e-5, JSON.stringify(report))
  assert.equal(report.live, 0)
  const { strips, bus, moved, cancelled } = report
  for (const result of [strips.clean, strips.bypass, strips.missing, strips.unavailable]) {
    assert.equal(result.dry, 0)
    assert.equal(result.stereo, 0)
  }
  for (const result of [strips.muted, strips.solo]) assert.equal(result.peak + result.level, 0)
  for (const result of [strips.clean, strips.bypass, strips.muted, strips.solo]) assert.equal(result.created, 0)
  assert.deepEqual(strips.aligned.timing, { sources: 0.001, returns: 0.010 })
  assert.equal(strips.aligned.onset, 528)
  assert.ok(Math.abs(strips.aligned.peak - 0.25 * (1 + 10 ** (-6 / 20))) < 1e-6 && !strips.aligned.stereo)
  assert.ok(Math.abs(strips.echo.onset - 12000) <= 1)
  assert.ok(Math.abs(strips.reverb.onset - 2880) <= 1)
  assert.ok(strips.neutral.dry < 1e-5 && !strips.neutral.stereo)
  assert.equal(strips.switched.tail, 0)
  assert.equal(strips.switched.active, 0)
  assert.ok(strips.switched.maxActive <= 3 * 6)
  assert.deepEqual(cancelled, { created: 0, active: 0, error: 0 })
  assert.deepEqual(report.bypassed, { created: 3, active: 0, error: 0 })
  assert.equal(bus.legacy + bus.removed + bus.idleCount + bus.inactive, 0)
  assert.ok(bus.difference > 0.005 && Math.abs(bus.limited - 10 ** (-18 / 20)) < 1e-6 && bus.zero === 0)
  assert.deepEqual(bus.waits.map(s => Math.round(48000 * s)), [484, 484, 0, 0])
  assert.deepEqual(moved.steady, [true, true, true, false])
  assert.deepEqual(moved.overlap, [0.01, 0])
  assert.ok(moved.jump < 0.012)
  const [, before, after, removed] = moved.taps
  assert.ok(before[0] > 0.01 && after[0] > 1.9 * before[0])
  for (const [pre, post] of [before, after]) assert.ok(Math.abs(20 * Math.log10(post / pre) + 6) < 0.001)
  assert.deepEqual(removed, [-1, -1])
  console.log('Editable effect chains', report.renders, 'stereo comparisons, maximum error', report.error,
    'minimum order separation', report.separation, 'live edit error', strips.neutral.dry,
    'worklets closed', report.created)
}
