// Run with node tests/routing-matrix.mjs. Each strip owns a time slot,
// so an unexpected contribution can be traced back to its source even
// when many strips share a return. Chrome renders without using speakers.
import './background.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'

const bundle = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import { mixerBuses, createMixer } from './packages/waterfall-core/src/sim/mixer'
    import { audioNodes } from './packages/waterfall-core/src/sim/audio-nodes'
    import { returnStage } from './packages/waterfall-core/src/sim/return-stage'
    import { tapeRack } from './packages/waterfall-core/src/sim/tape'
    import { defaults } from './packages/waterfall-core/src/sim/settings'
    import { OutputLevels } from './packages/waterfall-core/src/sim/output-levels'
    window.graph = { mixerBuses, createMixer, audioNodes, tapeRack, returnStage, defaults, OutputLevels }
  ` },
  write: false, bundle: true, target: 'es2022', minify: true,
})

async function matrix(rate) {
  const { mixerBuses, createMixer, audioNodes, tapeRack, returnStage, defaults } = window.graph
  const ids = mixerBuses.map(b => b.id), count = ids.length
  const labels = ['Dry', 'Send A', 'Send B', 'Return A', 'Return B', 'Sum', 'Speakers', 'Stream']
  const slot = 256, start = Math.ceil(rate * .18 / 128) * 128
  const size = start + slot * count + Math.ceil(.1 * rate)
  const amp = dB => dB <= -60 ? 0 : 10 ** (dB / 20)
  const scale = (pair, gain) => pair.map(v => v * gain)
  const pan = ([l, r], p) => {
    const angle = Math.abs(p) * Math.PI / 200
    return p < 0 ? [l + r * Math.sin(angle), r * Math.cos(angle)]
      : [l * Math.cos(angle), r + l * Math.sin(angle)]
  }
  let maxError = 0, checks = 0, scenes = 0
  const signal = i => [.06 + i * .0002, -.025 - i * .0004]
  const base = { ...defaults, audioReturnEchoBypass: 1, audioReturnReverbBypass: 1,
    audioTapeALevel: -4, audioTapeBLevel: -8, audioTapeAPan: 31, audioTapeBPan: -57,
    audioTapeAMute: 0, audioTapeBMute: 0, audioTapeASolo: 0, audioTapeBSolo: 0,
    effectChains: Object.fromEntries([...ids, 'TapeA', 'TapeB'].map(id => [id, []])) }
  const zero = [0, 0, 0, 0, 0, 0]
  const plans = [
    ['bypassed returns', -6, 3, 6],
    ['dry', 0, -60, -60], ['echo only', -60, -3, -60], ['room only', -60, -60, 2],
    ['quiet', -60, -60, -60], ['both', -7, -13, -2], ['hard left', 6, 0, -4, -100],
    ['hard right', -2, 5, 0, 100], ['inputs muted', 0, 0, 0, 0, { muted: true }],
  ]
  for (let mask = 0; mask < 16; mask++) plans.push([`returns ${mask}`, -5, -8, -11, undefined, {
    audioTapeASolo: mask & 1, audioTapeBSolo: mask >> 1 & 1,
    audioTapeAMute: mask >> 2 & 1, audioTapeBMute: mask >> 3 & 1,
  }])
  for (const id of ids) {
    const neighbor = ids[(ids.indexOf(id) + 1) % count]
    plans.push([`solo ${id}`, -8, -6, -9, undefined, { solo: id }])
    plans.push([`mute ${id}`, 0, -11, -4, undefined, { mute: id }])
    plans.push([`muted solo ${id}`, 0, 0, 0, undefined, { mute: id, solo: id }])
    plans.push([`paired solos ${id}`, -1, -2, -5, undefined, { solo: id, second: neighbor }])
    plans.push([`solo to B ${id}`, 0, 0, 0, undefined, { solo: id, audioTapeBSolo: 1 }])
    plans.push([`listen ${id}`, -8, -6, -9, undefined, { listen: id, solo: neighbor, audioTapeASolo: 1 }])
    plans.push([`listen muted ${id}`, 0, 0, 0, 0, { listen: id, mute: id }])
  }
  for (const [name, dry, a, b, position, flags = {}] of plans) {
    const { solo, second, listen, muted, mute, ...returns } = flags
    const s = { ...base, ...returns }
    // Compare each actual wet output to a separate processor fed only
    // the predicted send, with no return fader or pan on the reference.
    const wet = name !== 'bypassed returns'
    if (wet) Object.assign(s, {
      audioReturnEchoBypass: 0, audioReturnEchoMode: 0, audioReturnReverbBypass: 0,
      audioReturnEchoBeats: 0, audioReturnEchoMs: 20, audioReturnEchoCross: 0,
      audioReturnEchoFeedback: 0, audioReturnEchoLowCut: 0, audioRoom: 0,
      audioTail: 0, audioEarly: 0, audioWander: 0, audioDiffusion: 0, audioPredelay: 12,
    })
    const ctx = new OfflineAudioContext(20, size, rate)
    const nodes = audioNodes(ctx), sum = nodes.gain(1), direct = nodes.gain(1)
    const gorge = ctx.createBuffer(2, Math.round(rate * .05), rate)
    for (let ear = 0; ear < 2; ear++) gorge.getChannelData(ear)[Math.round(rate * .01)] = 1
    const library = { gorge, read: async () => gorge, rooms: new Map() }
    const tape = tapeRack(nodes, sum, undefined, undefined, library)
    direct.connect(sum)
    const mixer = createMixer(nodes, direct, tape.b.input, sum, tape)
    const join = ctx.createChannelMerger(20)
    join.connect(ctx.destination)
    // Take the normal speaker destination out of this multi-channel
    // recorder, then meter both branches independently after their gains.
    const output = new window.graph.OutputLevels(ctx, sum)
    output.speakers.disconnect(ctx.destination)
    const local = [0, 19, 53, 100][scenes % 4]
    const stream = [100, 0, 71, 24][(scenes >> 2) % 4]
    const localMute = scenes % 7 === 0
    output.listen(local)
    output.route(stream, localMute, true)
    const paths = [direct, tape.a.input, tape.b.input, tape.a.output, tape.b.output, sum, output.speakers, output.stream]
    const refs = []
    if (wet) for (const id of ['TapeA', 'TapeB']) {
      const src = ctx.createBufferSource(), out = nodes.gain(1)
      src.buffer = ctx.createBuffer(2, size, rate)
      const processor = returnStage(id, src, out, library)
      processor.update(s, true)
      paths.push(out)
      refs.push({ src, processor })
    }
    paths.forEach((path, i) => {
      const pair = ctx.createChannelSplitter(2)
      path.connect(pair)
      pair.connect(join, 0, 2*i)
      pair.connect(join, 1, 2*i+1)
    })
    const expected = []
    for (const [i, id] of ids.entries()) {
      const p = position ?? (i * 37 % 201 - 100)
      const isMuted = !!muted || id === mute
      const prefix = `audioMix${id}`
      for (const [key, value] of Object.entries({ Dry: dry, TapeA: a, TapeB: b, Pan: p, Mute: +isMuted, Solo: +(id === solo || id === second) }))
        s[prefix + key] = value
      const src = ctx.createBufferSource()
      src.buffer = ctx.createBuffer(2, slot, rate)
      signal(i).forEach((v, ear) => { src.buffer.getChannelData(ear)[0] = v })
      src.connect(mixer.inputs[id])
      src.start((start + i * slot) / rate)
      // Calculate from the user-facing routing rules, without using
      // production busAudible, busGain or any of the live node values.
      const active = !isMuted && (listen ? listen === id : !solo || solo === id || second === id)
      const pair = active ? pan(signal(i), p) : [0, 0]
      const wetOnly = !listen && (s.audioTapeASolo || s.audioTapeBSolo)
      const d = scale(pair, wetOnly ? 0 : amp(dry))
      const sendA = scale(pair, amp(a)), sendB = scale(pair, amp(b))
      for (const [k, ref] of refs.entries()) {
        const send = k === 0 ? sendA : sendB
        send.forEach((v, ear) => { ref.src.buffer.getChannelData(ear)[start + i * slot] = v })
      }
      expected.push([...d, ...sendA, ...sendB])
    }
    for (const ref of refs) ref.src.start()
    if (listen) mixer.monitor(listen)
    // Keep the reference values independent of changes to the live settings.
    mixer.update({ ...s })
    await Promise.all([mixer.ready, tape.ready, ...refs.map(r => r.processor.ready)])
    const pcm = await ctx.startRendering()
    const rows = Array.from({ length: 20 }, (_, i) => pcm.getChannelData(i))
    const wetOnly = !listen && (s.audioTapeASolo || s.audioTapeBSolo)
    const levels = [s.audioTapeAMute || (wetOnly && !s.audioTapeASolo) ? 0 : amp(-4),
      s.audioTapeBMute || (wetOnly && !s.audioTapeBSolo) ? 0 : amp(-8)]
    const energy = [0, 0]
    for (let n = 0; n < size; n++) {
      const i = (n - start) / slot
      const row = expected[i] ?? zero
      const retA = scale(pan([rows[16][n], rows[17][n]], 31), levels[0])
      const retB = scale(pan([rows[18][n], rows[19][n]], -57), levels[1])
      for (let ear = 0; ear < 2; ear++) {
        energy[0] += rows[16+ear][n] ** 2
        energy[1] += rows[18+ear][n] ** 2
      }
      const sum = [row[0] + retA[0] + retB[0], row[1] + retA[1] + retB[1]]
      const target = [...row, ...retA, ...retB, ...sum, ...scale(sum, localMute ? 0 : local / 100), ...scale(sum, stream / 100)]
      for (let ch = 0; ch < target.length; ch++) {
        const error = Math.abs(rows[ch][n] - target[ch])
        if (!(error < .000002)) {
          const path = labels[ch >> 1] + (ch % 2 ? ' R' : ' L')
          throw Error(`${rate} Hz ${name} / ${ids[i] ?? n} → ${path}: ${rows[ch][n]} expected ${target[ch]}`)
        }
        maxError = Math.max(maxError, error)
      }
    }
    checks += labels.length * 2 * size
    output.close()
    if (name === 'both' && !energy.every(x => x > .000001)) throw Error(`Missing wet reference: ${energy}`)
    for (const ref of refs) ref.processor.close()
    mixer.close()
    tape.close()
    scenes++
  }
  return { rate, strips: count, scenes, checks, maxError }
}

const browser = await launchChrome({ channel: 'chrome', args: ['--mute-audio'] })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('https://cascade.test/', route => route.fulfill({ contentType: 'text/html', body: '<title>Routing</title>' }))
  await page.goto('https://cascade.test/')
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  for (const rate of [48000, 32000, 44100, 96000]) console.log(await page.evaluate(matrix, rate))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
