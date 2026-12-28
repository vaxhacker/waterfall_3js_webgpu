import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Exercise the real post-insert sends, fixed return processors, and the
// common Master bus. A sparse stereo IR makes accidental dry paths visible.
export async function checkReverbInsert(page) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import { defaults } from './src/sim/settings'
        import { audioNodes } from './src/sim/audio-nodes'
        import { areaResponse } from './src/sim/environmental-acoustics'
        import { areaPresets } from './src/sim/environmental-design'
        import { createInsert } from './src/sim/insert'
        import { localPatch } from './src/sim/insert-design'
        import { createMixer } from './src/sim/mixer'
        import { reverbPresets } from './src/sim/reverb-design'
        import { SoundMixer } from './src/sim/sound-morph'
        import { tapeRack } from './src/sim/tape'
        window.reverbTest = { defaults, audioNodes, areaResponse, areaPresets, createInsert,
          localPatch, createMixer, reverbPresets, SoundMixer, tapeRack }
      `,
    },
    target: 'es2022', minify: true, bundle: true, write: false,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const report = await page.evaluate(async () => {
    const { defaults, audioNodes, areaResponse, areaPresets, createInsert,
      localPatch, createMixer, reverbPresets, SoundMixer, tapeRack } = window.reverbTest
    const rate = 48000, hit = 0.16 * rate
    const peak = x => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
    const onset = x => x.findIndex(v => Math.abs(v) > 1e-6) - hit
    const error = (x, y) => peak(x.map((v, i) => v - y[i]))
    const verb = ['Reverb']
    const off = { Birds: [], TapeA: [], TapeB: [] }
    const birds = { ...off, Birds: verb }
    const wet = { audioPredelay: 40, audioReverbMix: 100 }
    const base = {
      ...defaults, ...localPatch('Birds', wet), audioTempo: 120,
      audioTapeALevel: 0, audioTapeBLevel: 0, audioMixBirdsSolo: 1, audioMixBirdsTapeB: -60,
      audioReturnEchoBypass: 1, audioReturnReverbBypass: 1, effectChains: birds,
    }
    const send = id => ({ audioMixBirdsDry: -60, [`audioMixBirds${id}`]: 0 })
    let created = 0, renders = 0, reads = 0
    const live = new Set()
    function bench(seconds = 0.55) {
      const ctx = new OfflineAudioContext(2, Math.round(rate * seconds), rate)
      for (const [create, dispose] of [['createConvolver', 'disconnect'], ['createOscillator', 'stop']]) {
        const make = ctx[create].bind(ctx)
        ctx[create] = () => {
          const node = make()
          const close = node[dispose].bind(node)
          live.add(node)
          created++
          node[dispose] = (...args) => {
            live.delete(node)
            return close(...args)
          }
          return node
        }
      }
      const impulse = ms => {
        const ir = ctx.createBuffer(2, rate / 20, rate)
        for (const ear of [0, 1]) ir.getChannelData(ear)[ms * rate / 1000] = 1
        return ir
      }
      const library = { gorge: impulse(10), rooms: new Map(), read: async () => {
        reads++
        return impulse(20)
      } }
      function strike(input, left = 0.25, right = -0.125) {
        const source = ctx.createBufferSource()
        const signal = ctx.createBuffer(2, ctx.length, rate)
        signal.getChannelData(0)[hit] = left
        signal.getChannelData(1)[hit] = right
        source.buffer = signal
        source.connect(input)
        source.start()
      }
      return { ctx, library, strike }
    }
    async function render(patch = {}, edit = [], length = edit.length ? 1.1 : 0.55) {
      const { ctx, library, strike } = bench(length)
      const nodes = audioNodes(ctx)
      const sum = nodes.gain(1)
      sum.connect(ctx.destination)
      const rack = tapeRack(nodes, sum, undefined, undefined, library)
      const desk = createMixer(nodes, sum, rack.b.input, sum, rack)
      const s = { ...base, ...patch }
      if (s.audioMixDroneSolo) {
        strike(desk.inputs.Birds, 0.25, 0)
        strike(desk.inputs.Drone, 0, -0.125)
      } else strike(desk.inputs.Birds)
      async function apply(change) {
        Object.assign(s, change)
        desk.update(s, undefined, areaResponse(s))
        await Promise.all([desk.ready, rack.ready])
      }
      await apply()
      const jobs = edit.map(([time, change]) => ctx.suspend(time).then(async () => {
        await apply(change)
        return ctx.resume()
      }))
      const [pcm] = await Promise.all([ctx.startRendering(), ...jobs])
      desk.close()
      rack.close()
      renders++
      if (live.size) throw Error('Room nodes still live after close')
      return [pcm.getChannelData(0), pcm.getChannelData(1)]
    }

    const [dry] = await render({ effectChains: off })
    const [zero] = await render({ audioFxBirdsReverbMix: 0 })
    const [bypass] = await render({ audioFxBirdsReverbBypass: 1 })
    const [muted] = await render({ audioMixBirdsMute: 1 })
    const [empty] = await render({
      ...send('TapeB'), effectChains: { ...off, TapeB: verb }, audioFxTapeBReverbMix: 0,
    })
    const idle = created
    const [full] = await render()
    const [mix] = await render({ audioFxBirdsReverbMix: 35 })
    const [fixed] = await render({ ...send('TapeB'), effectChains: off, audioReturnReverbBypass: 0, audioPredelay: 40 })
    const [a] = await render({ ...send('TapeA'), effectChains: { ...off, TapeA: verb }, ...localPatch('TapeA', wet) })
    const [b] = await render({ ...send('TapeB'), effectChains: { ...off, TapeB: verb }, ...localPatch('TapeB', wet) })
    const [serial] = await render({
      ...send('TapeB'), effectChains: { ...birds, TapeB: verb }, audioReturnReverbBypass: 0,
      audioPredelay: 10, ...localPatch('TapeB', { audioPredelay: 20, audioReverbMix: 100 }),
    })
    const [sourceWait] = await render({
      effectChains: { ...birds, Drone: ['Glue'] }, audioFxDroneGlueMix: 100, audioFxDroneGlueLookahead: 2,
    })
    const [returnWait] = await render({
      ...send('TapeA'), effectChains: { ...off, TapeA: verb, TapeB: ['Glue'] }, ...localPatch('TapeA', wet),
      audioFxTapeBGlueMix: 100, audioFxTapeBGlueLookahead: 2,
    })
    // Hit during a live bypass ramp. A parallel return with no remaining
    // effects must not fade up a dry wire while its gate is closing.
    const [leak] = await render({
      ...send('TapeB'), effectChains: { ...off, TapeB: verb },
      audioFxTapeBPredelay: 600, audioFxTapeBReverbMix: 100,
    }, [[0.154, { audioFxTapeBReverbBypass: 1 }]])
    const [left, right] = await render({
      audioFxBirdsRoom: 1, audioMixDroneSolo: 1, audioMixDroneTapeB: -60, effectChains: { ...birds, Drone: verb },
      ...localPatch('Drone', { ...wet, audioRoom: 1, audioDelayBeats: 1 }),
    })
    const sameRoom = reads
    // The two sparse responses put energy in different places. Check the
    // entire wet waveform, including a continuous intermediate setting.
    const ir = { audioFxBirdsIRMode: 1, audioFxBirdsIRTarget: 1 }
    const [plainB] = await render({ audioFxBirdsRoom: 1 })
    const [morphA] = await render({ ...ir, audioFxBirdsIRMorph: 0 })
    const [morphB] = await render({ ...ir, audioFxBirdsIRMorph: 100 })
    const [morphHalf] = await render({ ...ir, audioFxBirdsIRMorph: 50 })
    const [forestA] = await render({ audioFxBirdsRoom: 5 })
    const [forestB] = await render({ ...ir, audioFxBirdsIRTarget: 5, audioFxBirdsIRMorph: 100 })
    const [held] = await render({ ...ir, audioFxBirdsIRFreeze: 1 })
    const [fixedB] = await render({ ...send('TapeB'), effectChains: off, audioReturnReverbBypass: 0,
      audioPredelay: 40, audioIRMode: 1, audioIRTarget: 1, audioIRMorph: 100 })
    // Capture the first strike, then use it as the impulse for the next
    // one. Wait for the real processor message at the suspend point rather
    // than racing an offline render against the main thread.
    async function capture() {
      const { ctx, library } = bench(1.5)
      const nodes = audioNodes(ctx), output = nodes.gain(1)
      output.connect(ctx.destination)
      const rack = tapeRack(nodes, output, undefined, undefined, library)
      const desk = createMixer(nodes, output, rack.b.input, output, rack)
      const patch = { ...base, audioFxBirdsIRMode: 2, audioFxBirdsIRHold: 1, audioFxBirdsIRMorph: 100 }
      desk.update(patch, undefined, areaResponse(patch))
      await Promise.all([desk.ready, rack.ready])
      const source = ctx.createBufferSource()
      const clicks = ctx.createBuffer(2, ctx.length, rate)
      for (const t of [.16, .9]) clicks.getChannelData(0)[rate * t] = .25
      source.buffer = clicks
      source.connect(desk.inputs.Birds)
      source.start()
      const before = created
      const suspended = ctx.suspend(.65).then(async () => {
        for (let i = 0; i < 100 && created === before; i++) await new Promise(resolve => setTimeout(resolve, 5))
        await ctx.resume()
      })
      const [pcm] = await Promise.all([ctx.startRendering(), suspended])
      const x = pcm.getChannelData(0)
      const levels = [peak(x.subarray(.19 * rate, .24 * rate)), peak(x.subarray(.92 * rate, .99 * rate)),
        peak(x.subarray(1.12 * rate, 1.18 * rate))]
      desk.close()
      rack.close()
      renders++
      if (live.size) throw Error('Capture still active after shutdown')
      return levels
    }
    const captureLevels = await capture()
    const irCheck = [error(morphA, full), error(morphB, plainB), error(fixedB, plainB),
      error(morphHalf, full.map((v,i) => .5 * (v + plainB[i]))), peak(held.subarray(rate * .4)), error(forestA, forestB)]

    // Verify measured-room selection, synthesized presets and the six
    // geometry taps against the original 100% wet Return B processor.
    const comparisons = []
    for (const room of [{ audioRoom: 1, audioPredelay: 16 }, reverbPresets['Velvet plate'], areaPresets['Below the pool']]) {
      const actual = await render(localPatch('Birds', { ...room, audioReverbMix: 100 }))
      const expected = await render({ ...send('TapeB'), ...room, effectChains: off, audioReturnReverbBypass: 0 })
      for (const ear of [0, 1]) comparisons.push([error(actual[ear], expected[ear]), peak(expected[ear])])
    }

    // Each digital program must produce a real, distinct signal through
    // both the source insert and the fixed Return B. The reverse envelope
    // needs enough time to reach the end of the programmed response.
    const digital = []
    for (const name of ['’80s kit', 'Reverse hit', 'Stepped bloom', 'Neon hall']) {
      const room = reverbPresets[name]
      const actual = await render(localPatch('Birds', { ...room, audioReverbMix: 100 }), [], 1.65)
      const fixed = await render({ ...send('TapeB'), ...room, effectChains: off, audioReturnReverbBypass: 0 }, [], 1.65)
      for (const ear of [0, 1]) comparisons.push([error(actual[ear], fixed[ear]), peak(fixed[ear])])
      digital.push([room.audioRoom, onset(actual[0]), peak(actual[0])])
    }
    const rooms = []
    for (const name of ['Wandering hall', 'Silk plate', 'Glass chamber', 'Prism cloud', 'Dusk room', 'Steel room']) {
      const space = reverbPresets[name]
      const patch = localPatch('Birds', { ...space, audioReverbMix: 100 })
      const actual = await render(patch, [], 1.2)
      const fixed = await render({ ...send('TapeB'), ...space, effectChains: off, audioReturnReverbBypass: 0 }, [], 1.2)
      for (const ear of [0, 1]) comparisons.push([error(actual[ear], fixed[ear]), peak(fixed[ear])])
      rooms.push([space.audioRoom, onset(actual[0]), peak(actual[1].subarray(rate * .45))])
    }
    // At full Area, the previous program must not change the sound of
    // the scene, even with pre-delay modulation left up.
    const scene = { ...reverbPresets['Wandering hall'], audioReverbMix: 100, audioArea: 100 }
    const onlyArea = await render(localPatch('Birds', scene))
    const plainArea = await render(localPatch('Birds', { ...scene, audioRoom: 0 }))
    for (const ear of [0, 1]) comparisons.push([error(onlyArea[ear], plainArea[ear]), peak(plainArea[ear])])
    const tails = []
    for (const [stop, resume] of [
      [{ audioFxBirdsReverbBypass: 1 }, { audioFxBirdsReverbBypass: 0 }],
      [{ audioMixBirdsMute: 1 }, { audioMixBirdsMute: 0 }],
      [{ effectChains: off }, { effectChains: birds }],
    ]) {
      for (const patch of [{ audioFxBirdsTail: 45 }, localPatch('Birds', reverbPresets['Wandering hall'])]) {
        const [x] = await render(patch, [[0.34, stop], [0.68, resume]])
        tails.push([peak(x.subarray(hit, rate * 0.34)), peak(x.subarray(rate * 0.68))])
      }
    }

    // Under rapid edits the previous graph can be audible while the next
    // graph warms up. Bound concurrent voices and check restored unity.
    async function moves() {
      const { ctx, library } = bench(0.9)
      const source = ctx.createConstantSource()
      source.offset.value = 0.125
      source.start()
      const unit = createInsert('Birds', source, ctx.destination, undefined, undefined, library)
      const s = { ...base, audioFxBirdsReverbMix: 48, effectChains: off }
      unit.update(s)
      let maximum = 0
      const jobs = [
        [0.08, verb], [0.09, ['EQ', 'Reverb']], [0.13, ['Reverb', 'EQ']], [0.17, []],
        [0.23, verb], [0.31, verb, 1], [0.38, verb], [0.46, []], [0.52, verb], [0.61, []],
      ].map(([time, order, bypass = 0]) => ctx.suspend(time).then(async () => {
        unit.update({ ...s, effectChains: { Birds: order }, audioFxBirdsReverbBypass: bypass })
        await unit.ready
        maximum = Math.max(maximum, live.size)
        return ctx.resume()
      }))
      const [pcm] = await Promise.all([ctx.startRendering(), ...jobs])
      const x = pcm.getChannelData(0)
      const jump = x.reduce((m, v, i) => Math.max(m, Math.abs(v - (x[i - 1] ?? v))), 0)
      const retired = live.size
      unit.close()
      return { jump, maximum, retired, end: peak(x.subarray(rate * 0.72).map(v => v - 0.125)) }
    }

    // An identity EQ can move across a live room without replacing its
    // delay line. A fresh 600 ms pre-delay would outlast the entire rack
    // crossfade. Compare both ears before, during and long after the edits.
    const allocations = []
    async function continuity(id, changes = []) {
      const { ctx, library } = bench(2.25)
      const before = created
      const source = ctx.createBufferSource()
      const signal = ctx.createBuffer(2, ctx.length, rate)
      for (const ear of [0, 1]) {
        const x = signal.getChannelData(ear)
        for (let i = 0; i < 1.45 * rate; i++) x[i] = 0.125 * Math.sin((ear ? 346 : 220) * 2 * Math.PI * i / rate)
      }
      source.buffer = signal
      source.start()
      const aux = id === 'TapeB'
      const input = aux ? ctx.createGain() : source
      const unit = createInsert(id, input, ctx.destination, undefined, aux ? source : undefined, library)
      const s = { ...base, ...localPatch(id, { audioPredelay: 600, audioReverbMix: 100, audioTail: 4 }) }
      async function apply(order) {
        unit.update({ ...s, effectChains: { [id]: order } }, 0, true, aux)
        await unit.ready
      }
      await apply(verb)
      const jobs = changes.map(([time, order]) => ctx.suspend(time).then(async () => {
        await apply(order)
        return ctx.resume()
      }))
      const [pcm] = await Promise.all([ctx.startRendering(), ...jobs])
      unit.close()
      if (live.size) throw Error('Room still active after rack disposal')
      allocations.push(created - before)
      return [pcm.getChannelData(0), pcm.getChannelData(1)]
    }
    const original = await continuity('Birds')
    const front = ['Reverb', 'EQ'], back = ['EQ', 'Reverb']
    const history = []
    for (const id of ['Birds', 'TapeB', 'Master']) {
      const edited = await continuity(id, [
        [0.8, front], [1, back], [1.09, verb], [1.1, back], [1.15, verb],
        [1.195, front], [1.21, back], [1.31, verb],
      ])
      for (const ear of [0, 1]) history.push([error(original[ear], edited[ear]), peak(edited[ear])])
    }

    // A room bypassed while a replacement is pending must still retire.
    // Its delayed impulse must not return when the new route opens.
    const [retiredRoom] = await render({ audioFxBirdsPredelay: 600 }, [
      [0.29, { audioFxBirdsReverbBypass: 1 }],
      [0.32, { effectChains: { ...off, Birds: front } }],
      [0.46, { effectChains: { ...off, Birds: back } }],
      [0.64, { audioFxBirdsReverbBypass: 0 }],
    ])

    async function cancelled() {
      const { ctx, library } = bench()
      const unit = createInsert('Birds', ctx.createGain(), ctx.destination, undefined, undefined, library)
      let finish
      library.read = () => new Promise(resolve => { finish = resolve })
      unit.update({ ...base, audioFxBirdsRoom: 1 })
      const ready = unit.ready
      unit.update({ ...base, effectChains: off })
      const before = created
      finish(ctx.createBuffer(2, 128, rate))
      await ready
      unit.close()
      return created - before
    }
    const moved = await moves()
    const stale = await cancelled()

    // A synthesized impulse is deterministic across independent studios.
    // Inject at the shared bus to check ordering across the fader and to
    // isolate reverb from every instrument, including the two return sends.
    async function master(order, bypass = 0, pause = false) {
      const { ctx, strike } = bench()
      const engine = new SoundMixer(ctx)
      const s = {
        ...base, audioLevel: 0, audioEqTrim: -6, audioFxMasterRoom: 5, audioFxMasterPredelay: 40,
        audioFxMasterReverbMix: 100, audioFxMasterReverbBypass: bypass,
        effectChains: { ...off, Master: order },
      }
      strike(engine.keyTap)
      engine.update(0, 1, s, 0)
      await engine.ready
      const edit = pause && ctx.suspend(0.22).then(() => {
        engine.update(0, 1, { ...s, effectChains: { ...off, Master: front } }, 0.22)
        return ctx.resume()
      })
      const stop = pause && ctx.suspend(0.24).then(() => {
        engine.silence()
        return ctx.resume()
      })
      const [pcm] = await Promise.all([ctx.startRendering(), edit, stop])
      engine.close()
      return pcm.getChannelData(0)
    }
    const open = await master(verb)
    const trimmed = await master(['Reverb', 'EQ'])
    const skipped = await master(verb, 1)
    const paused = await master(verb, 0, true)
    delete window.reverbTest
    return {
      renders, irCheck, captureLevels, created, active: live.size, idle, sameRoom, comparisons, digital, rooms, history, allocations, tails, moved, stale,
      silence: peak(muted) + peak(empty) + peak(leak) + peak(retiredRoom),
      transparent: error(dry, bypass) + error(dry, zero),
      blend: error(mix, full.map((v, i) => 0.35 * v + 0.65 * dry[i])),
      returns: error(a, fixed) + error(b, fixed) + error(fixed, full),
      delays: [dry, full, serial, left, right, skipped, open, sourceWait, returnWait].map(onset),
      master: [peak(open), peak(trimmed) / peak(open)],
      paused: peak(paused.subarray(0.45 * rate)),
    }
  })
  console.log('Reverb insert renders', report)
  assert.equal(report.active + report.idle + report.stale, 0)
  assert.equal(report.sameRoom, 1)
  assert.ok(report.irCheck.slice(0, 4).every(v => v < 1e-6), JSON.stringify(report.irCheck))
  assert.ok(report.irCheck[5] < 1e-6, JSON.stringify(report.irCheck))
  assert.ok(report.irCheck[4] > 1e-6, 'wet spectrum survives the input impulse')
  const [before, direct, capture] = report.captureLevels
  assert.ok(before > 1e-6 && direct < before * .005 && capture > 1e-5, JSON.stringify(report.captureLevels))
  assert.deepEqual(report.digital.map(([id]) => id), [11, 12, 13, 14])
  assert.equal(new Set(report.digital.map(([, start]) => start)).size, 4)
  assert.deepEqual(report.rooms.map(([id]) => id), [20, 21, 22, 23, 24, 25])
  assert.equal(new Set(report.rooms.map(([, start]) => start)).size, 6)
  for (const [, , tail] of report.rooms) assert.ok(tail > 1e-7)
  assert.equal(report.transparent + report.silence, 0)
  assert.ok(report.blend + report.returns < 1e-6)
  for (const [diff, peak] of [...report.comparisons, ...report.history]) assert.ok(diff < 1e-6 && peak > 0.0001)
  assert.deepEqual(report.allocations, [3, 3, 3, 3], 'One convolver and two oscillators per room')
  for (const [peak, remaining] of report.tails) assert.ok(peak > 0.0001 && remaining === 0)
  const expected = [0, 50, 100, 60, 122.5, 0, 56, 60, 60]
  for (const [i, delay] of report.delays.entries()) {
    assert.ok(Math.abs(delay - expected[i] * 48) <= 2, `Onset ${i} at ${delay} samples`)
  }
  const { jump, maximum, retired, end } = report.moved
  assert.equal(retired + end, 0)
  assert.ok(jump < 0.002 && maximum <= 9)
  assert.ok(report.master[0] > 0.001 && Math.abs(report.master[1] - 10 ** (-6 / 20)) < 0.001)
  assert.ok(report.paused < 1e-8)
}
