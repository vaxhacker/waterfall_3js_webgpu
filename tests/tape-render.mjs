import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Production minification matters. The two functions that form the worklet
// are serialized into a Blob, including in the downloadable single file.
export async function checkTapeRender(page) {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        import { audioNodes } from './packages/waterfall-core/src/sim/audio-nodes'
        import { createMixer } from './packages/waterfall-core/src/sim/mixer'
        import { tapePatch } from './packages/waterfall-core/src/sim/tape-design'
        import { tapeRack } from './packages/waterfall-core/src/sim/tape'
        import { audioDefaults as defaults } from './packages/waterfall-core/src/sim/audio-design'
        import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
        window.tapeTools = { audioNodes, createMixer, tapePatch, tapeRack, defaults, SoundMixer }
      `,
      resolveDir: process.cwd(),
    },
    target: 'es2022', minify: true, bundle: true, write: false,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const report = await page.evaluate(async () => {
    const { audioNodes, createMixer, tapeRack, defaults, tapePatch, SoundMixer } = window.tapeTools
    const rate = 48000
    const clean = { Speed: 30, TubePre: 0, TubePost: 0, Saturation: 0, Bump: 0, Wow: 0, Flutter: 0 }
    const base = {
      ...defaults, ...tapePatch('TapeA', clean), ...tapePatch('TapeB', clean),
      audioReturnEchoBypass: 1, audioReturnReverbBypass: 1, audioTapeBHeadBypass: 0,
      audioTapeALevel: 0, audioTapeBLevel: 0, audioMixFallsTapeB: -60, audioMixFallsSolo: 1,
    }
    const send = { audioMixFallsDry: -60, audioMixFallsTapeA: 0 }
    const peak = (x) => x.reduce((max, value) => Math.max(max, Math.abs(value)), 0)
    const rms = (x) => Math.sqrt(x.reduce((sum, i) => sum + i * i, 0) / x.length)
    async function render(changes, stereo = false, hz = 1000, disable = false) {
      const ctx = new OfflineAudioContext(4, rate / 2, rate)
      const nodes = audioNodes(ctx)
      const sum = nodes.gain(1), onReturn = nodes.gain(1), eq = nodes.gain(1)
      sum.connect(eq)
      const channels = ctx.createChannelMerger(4)
      for (const [i, stream] of [eq, onReturn].entries()) {
        const split = ctx.createChannelSplitter(2)
        stream.connect(split)
        for (let ear = 0; ear < 2; ear++) split.connect(channels, ear, 2 * i + ear)
      }
      channels.connect(ctx.destination)
      const rack = tapeRack(nodes, sum, eq)
      const mixer = createMixer(nodes, sum, rack.b.input, eq, rack)
      rack.a.output.connect(onReturn)
      rack.b.output.connect(onReturn)
      const source = ctx.createBufferSource()
      source.buffer = ctx.createBuffer(stereo ? 2 : 1, ctx.length, rate)
      const x = source.buffer.getChannelData(0)
      for (let j = 0; j < x.length; j++) x[j] = 0.12 * Math.sin((2 * Math.PI * j * hz) / rate)
      if (stereo) source.buffer.getChannelData(1).set(x.map((v) => -v))
      source.connect(mixer.inputs.Falls)
      source.start()
      const s = { ...base, ...changes }
      mixer.update(s)
      await rack.ready
      const state = ['Tape', 'TapeA', 'TapeB'].map((id) => rack.read(id)?.state ?? 'off')
      const events = disable ? [0.085, 0.29].map((time) => ctx.suspend(time).then(() => {
        // Reuse one live frame, as a continuously modulated scene does.
        s.audioTapeBypass = 1
        mixer.update(s)
        return ctx.resume()
      })) : []
      const [pcm] = await Promise.all([ctx.startRendering(), ...events])
      const tracks = [0, 1, 2, 3].map((i) => pcm.getChannelData(i).subarray(0.3 * rate))
      const [l, r] = tracks
      const error = peak(l.map((v, i) => v - x[i + 0.3 * rate]))
      const stereoError = peak(l.map((v, i) => v + (stereo ? 1 : -1) * r[i]))
      rack.close()
      return { state, gain: tracks.map((x) => rms(x) * Math.SQRT2 / 0.12), error, stereoError }
    }
    const dry = await render({ audioTapeHiss: 100, audioTapeTubePre: 24 })
    const active = await render({ ...tapePatch('Tape', clean), audioTapeSaturation: 100 })
    const head = { ...clean, TubePre: 22, TubePost: 15, Saturation: 60, RecordValve: 1, PlayValve: 2, Stock: 1 }
    const record = await render(tapePatch('Tape', head))
    const original = await render(tapePatch('Tape', { ...head, RecordValve: 0, PlayValve: 0, Stock: 0 }))
    const aux = await render({ ...send, ...tapePatch('TapeA', head) })
    const restored = await render({ ...tapePatch('Tape', clean), audioTapeSaturation: 100 }, false, 1000, true)
    const a = await render({ ...send, audioTapeALevel: 0 }, true)
    const b = await render({ audioMixFallsTapeB: 0, audioTapeBSolo: 1, audioTapeBLevel: -6 })
    const pan = await render({ ...send, audioMixFallsPan: -100 })
    const balance = await render({ ...send, audioTapeAPan: 100 })
    const returnEQ = await render({ ...send,audioTapeAMid:-7.5,audioTapeAMidHz:1000 },true)
    const returnFlat = await render({ ...send,audioTapeAMid:-7.5,audioTapeAMidHz:1000,audioTapeABypass:1 })
    const tone = await render({ ...send, audioMixFallsMid: 6, audioMixFallsMidHz: 1000 })
    const muted = await render({ ...send, audioMixFallsMute: 1 })
    const other = await render({ ...send, audioMixFallsSolo: 0, audioMixDroneSolo: 1 })
    const closed = await render({ ...send, audioTapeAMute: 1 })
    const high = []
    for (const Speed of [1.875, 3.75, 7.5, 15, 30]) {
      const row = await render(tapePatch('Tape', { ...clean, Speed }), false, 10000)
      high.push(20 * Math.log10(row.gain[0]))
    }
    // A cut still has two live decks for 220 ms. The stable output and
    // meter source should follow the new deck and go quiet on suspension.
    const ctx = new OfflineAudioContext(2, rate, rate)
    const engine = new SoundMixer(ctx)
    const from = {
      ...defaults, macroMap: [], routes: {}, audioPad: 65, audioLevel: 54, audioResponse: 0, audioMixDroneSolo: 1,
      audioReturnEchoBypass: 1, audioReturnReverbBypass: 1, audioTapeBHeadBypass: 0,
      audioTapeBLevel: -60, audioTapeBypass: 0, audioTapeWow: 51,
    }
    const to = { ...from, audioTapeBypass: 1, audioMixDroneDry: -60, audioMixDroneTapeB: 0, audioTapeBLevel: -3 }
    const output = engine.output
    const state = () => ['Tape', 'TapeB'].map((id) => engine.tapeMeter(id)?.state ?? 'off')
    engine.update(1, 1, from, 0)
    await engine.ready
    const transitions = [state()]
    const events = [0.31, 0.62, 0.76].map((time, i) => ctx.suspend(time).then(async () => {
      if (i === 0) engine.jump(from, to)
      if (i === 2) engine.silence()
      else engine.update(1, 1, to, time)
      await engine.ready
      if (output !== engine.output) throw Error('Capture output replaced on a cut')
      transitions.push(state())
      return ctx.resume()
    }))
    const [pcm] = await Promise.all([ctx.startRendering(), ...events])
    const track = pcm.getChannelData(0)
    const passage = {
      peak: peak(track),
      before: rms(track.subarray(rate * 0.18, rate * 0.29)),
      after: rms(track.subarray(rate * 0.58, rate * 0.73)),
      muted: peak(track.subarray(rate * 0.95)),
    }
    engine.close()

    // A 1 kHz carrier can reach the output only by passing through both
    // wet returns and master tape. Read the actual pre/post Output EQ taps
    // while a 6 dB bell cut and 6 dB bus reduction are active together.
    const graph = new OfflineAudioContext(2, rate, rate)
    const stack = new SoundMixer(graph)
    const setup = {
      ...base, ...tapePatch('Tape', clean),
      audioCarrier: 80, audioCarrierHz: 1000, audioResponse: 0, audioLevel: 60,
      audioMixFallsSolo: 0, audioMixCarrierSolo: 1, audioMixCarrierDry: -60,
      audioMixCarrierTapeA: 0, audioMixCarrierTapeB: -12,
      audioEqCGain: -6, audioEqCHz: 1000,
      audioGlueMix: 100, audioGlueThreshold: -66, audioGlueRatio: 4, audioGlueRange: 6,
      audioGlueAttack: 1, audioGlueMakeup: 0, audioGlueMatch: 0,
    }
    stack.update(1, 1, setup, 0)
    await stack.ready
    const taps = [stack.eqScope.open(true), stack.eqScope.open(false)]
    const measure = () => taps.map((tap) => {
      const left = new Float32Array(2048)
      if (!tap.read(undefined, left)) throw Error('Missing Output EQ tap')
      return rms(left)
    })
    measure()
    const sources = ['Tape', 'TapeA', 'TapeB'].map((id) => stack.tapeMeter(id)?.state)
    const outputSignal = await graph.startRendering()
    const [pre, post] = measure()
    const captured = rms(outputSignal.getChannelData(0).subarray(-2048))
    const chain = {
      sources, glue: stack.glue?.state, pre,
      eqDB: 20 * Math.log10(post / pre),
      glueDB: 20 * Math.log10(captured / (post * 0.014 * setup.audioLevel)),
    }
    for (const tap of taps) tap.close()
    stack.close()
    return { dry, active, record, original, aux, restored, a, b, returnEQ,returnFlat,tone, pan, balance, muted, other, closed, high, passage, transitions, chain }
  })
  const detail = JSON.stringify(report)
  const { dry, active, restored, a, b, returnEQ,returnFlat,tone, pan, balance, high, passage, transitions } = report
  assert.deepEqual(dry.state, ['off', 'off', 'off'])
  assert.equal(dry.error, 0)
  assert.deepEqual(active.state, ['active', 'off', 'off'])
  assert.ok(active.gain[0] < 0.75 && active.gain[0] > 0.25, detail)
  assert.equal(active.stereoError, 0)
  assert.equal(restored.error, 0)
  assert.deepEqual(report.record.state, ['active', 'off', 'off'])
  assert.deepEqual(report.aux.state, ['off', 'active', 'off'])
  assert.equal(report.record.stereoError, 0)
  assert.ok(report.record.gain[0] > .01 && Math.abs(report.record.gain[0] - report.original.gain[0]) > .01, detail)
  assert.ok(Math.abs(report.aux.gain[0] - report.record.gain[0]) < .0001, detail)
  assert.deepEqual(a.state, ['off', 'active', 'off'])
  assert.ok(Math.abs(a.gain[0] - 1) < 0.01 && a.stereoError < 1e-6, detail)
  assert.ok(Math.abs(a.gain[2] / a.gain[0] - 1) < 1e-5, detail)
  assert.deepEqual(b.state, ['off', 'off', 'active'])
  assert.ok(Math.abs(b.gain[0] - 0.501) < 0.006 && b.stereoError === 0, detail)
  for(const i of [0,1,2,3]){
    assert.ok(Math.abs(returnEQ.gain[i]/a.gain[i] - 10**(-7.5/20))<.0002,detail)
  }
  assert.ok(Math.abs(returnFlat.gain[0]/a.gain[0]-1)<.0001,detail)
  assert.ok(Math.abs(tone.gain[0] / a.gain[0] - 10 ** (6 / 20)) < 1e-4, detail)
  assert.ok(pan.gain[0] > 1 && pan.gain[1] < 1e-6 && balance.gain[0] < 1e-6 && balance.gain[1] > 1, detail)
  for (const row of [report.closed, report.muted, report.other]) assert.deepEqual(row.gain, [0, 0, 0, 0])
  assert.ok(high.every((n, i) => !i || n > high[i - 1]) && high[0] < -12 && high[4] > -1, detail)
  assert.deepEqual(transitions, [['active', 'off'], ['off', 'active'], ['off', 'active'], ['off', 'off']])
  assert.ok(passage.peak < 0.71 && passage.before > 0.001 && passage.after > 0.001 && passage.muted < 1e-5, detail)
  const { chain } = report
  assert.deepEqual(chain.sources, ['active', 'active', 'active'])
  assert.equal(chain.glue, 'active')
  assert.ok(chain.pre > 0.01 && Math.abs(chain.eqDB + 6) < 0.06 && Math.abs(chain.glueDB + 6) < 0.06, detail)
  console.log('Tape · Output EQ', chain.eqDB.toFixed(2), 'dB · Bus glue', chain.glueDB.toFixed(2), 'dB')
  console.log('Tape graph · 10 kHz gain (dB)', high.map((n) => +n.toFixed(2)), '· bypass sample error', dry.error, restored.error)
}
