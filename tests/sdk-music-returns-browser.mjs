// Four returns through the real effects, in an export and on a running desk.
// Chrome renders without speakers. Run with node tests/sdk-music-returns-browser.mjs
// Add --no-underruns to require browser counters and zero reported losses.
import './background.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { quiet, soundPage } from '../build/sound-levels.mjs'
import { policy } from '../build/sdk-check.mjs'

/** Music modules in one script, resolved like the installed packages. */
async function bundle(contents) {
  const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
  const { targets } = policy(manifest('packages/sdk'), manifest('src'))
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: resolve('examples/mixer') },
    alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
    bundle: true, write: false, format: 'esm', target: 'es2022',
    loader: { '.css': 'text', '.wgsl': 'text' },
  })
  return outputFiles[0].text
}

function setup() {
  const { mixKey, renderSong } = window
  /** Two instruments on two strips, quiet enough to stay clear of the master limiter. */
  function song(first = 0) {
    const p = new MusicProject()
    const strips = [p.addAudioTrack(), p.addAudioTrack()]
    const tracks = [p.addMidiTrack(), p.addMidiTrack()]
    p.receive('Wf33', tracks[0])
    p.sequence.editChain(tracks[1], { add: 'rainweir' })
    tracks.forEach((n, i) => {
      p.routeAudio(n, strips[i])
      for (const step of [1, 6, 11]) p.sequence.setStep(n, step + i + first, { note: 50 + step + 7 * i, velocity: 90 })
    })
    p.tune({ audioLevel: 30, ...Object.fromEntries(strips.map(id => [mixKey(id, 'Dry'), -12])) })
    return { p, strips }
  }
  /** One effect chain in the settings of any return. A and B lose their fixed Echo and Reverb. */
  function load(p, id, chain, values, level = -6) {
    const channel = p.returnChannel(id)
    const own = id === 'A' || id === 'B'
    p.tune({
      effectChains: { ...p.settings.effectChains, [channel]: chain },
      ...Object.fromEntries(Object.entries(values).map(([key, x]) => ['audioFx' + channel + key, x])),
      [own ? 'audio' + channel + 'Level' : mixKey(channel, 'Dry')]: level,
      ...(own && { audioReturnEchoBypass: 1, audioReturnReverbBypass: 1, audioTapeAHeadBypass: 1, audioTapeBHeadBypass: 1 }),
    })
  }
  const parts = pcm => [0, 1].map(ear => pcm.getChannelData(ear))
  const peak = pcm => Math.max(...parts(pcm).map(x => x.reduce((top, v) => Math.max(top, Math.abs(v)), 0)))
  /** Largest sample left after subtracting the renders in `less` and adding those in `more`. */
  const rest = (a, less, more = [], from = 0, to = a.length) => {
    let top = 0
    for (const ear of [0, 1]) for (let i = from; i < to; i++) {
      let x = a.getChannelData(ear)[i]
      for (const b of less) x -= b.getChannelData(ear)[i]
      for (const b of more) x += b.getChannelData(ear)[i]
      top = Math.max(top, Math.abs(x))
    }
    return top
  }
  /** The same with the second where it happens. */
  const spot = (a, less, more) => {
    const top = rest(a, less, more)
    let from = 0, to = a.length
    while (to - from > 1) {
      const half = (from + to) >> 1
      if (rest(a, less, more, half) === top) from = half
      else to = half
    }
    return [top, from / 48000]
  }
  window.desk = { song, load, peak, rest, spot, render: p => renderSong(p, p.sequence.seconds) }
}

// A room reaches the audio thread by message, so no two renders of it are alike.
// Exact comparisons use an EQ and a compressor. Rooms only have to be heard.
const reverb = [['Reverb'], { ReverbMix: 100 }]
const eq = [['EQ'], { EqBGain: 9, EqDGain: -8 }]
const glue = [['Glue'], { GlueMix: 100, GlueLookahead: 2, GlueThreshold: -40, GlueRatio: 4, GlueMakeup: 6 }]

async function exports({ reverb, eq, glue }) {
  const { song, load, peak, rest, spot, render } = window.desk
  const { mixKey, renderSong, renderStrips, renderTap } = window
  const out = {}
  const { p, strips: [a] } = song()
  const dry = await render(p)
  out.peak = peak(dry)
  out.repeat = rest(dry, [await render(p)])

  // An empty return stays silent, and a removed one leaves nothing.
  p.addReturn()
  p.setSend(a, 'C', 0)
  out.empty = rest(await render(p), [dry])
  load(p, 'C', ...eq)
  const wet = await render(p)
  out.wet = rest(wet, [dry])
  const transport = new MusicTransport(p)
  const history = new MusicHistory(new MusicDocuments(p, transport))
  p.removeReturn('C')
  out.removed = rest(await render(p), [dry])
  history.undo()
  history.close()
  transport.close()
  out.undone = rest(await render(p), [wet])
  out.stem = peak(await renderTap(p, { bus: p.returnChannel('C'), stage: 'mixer' }))

  // The Export window can play each track alone through the returns. Behind C
  // those files have to add up to the song. 24 dB lower, as for four returns below.
  {
    const { p, strips } = song()
    p.addReturn()
    p.tune(Object.fromEntries(strips.map(bus => [mixKey(bus, 'Dry'), -36])))
    load(p, 'C', ...eq)
    for (const bus of strips) p.setSend(bus, 'C', -3)
    const alone = []
    const { seconds } = p.sequence
    await renderStrips(p, strips, seconds, { mixed: true }, (_, buffer) => alone.push(buffer))
    const whole = await renderSong(p, seconds, undefined, {})
    out.alone = { files: alone.length, peak: Math.min(...alone.map(peak)), rest: rest(whole, alone) }
  }

  // C with the settings of B has to sound like B, also when effects look ahead.
  out.twins = {}
  for (const [name, chain, ahead] of [['reverb', reverb, false], ['eq', eq, false], ['glue', glue, false], ['eq after look-ahead', eq, true], ['glue after look-ahead', glue, true]])
    for (const mode of ['pre', 'post']) {
      // A return with only Glue fades A and B in over 9 ms at the start of an export,
      // while C starts at once. Let these notes begin after that.
      const first = name.startsWith('glue') ? 4 : 0
      const both = []
      for (const id of ['B', 'C', 'B', 'C']) {
        const { p, strips: [a] } = song(first)
        if (id === 'C') p.addReturn()
        load(p, id, ...chain)
        p.setSend(a, id, -3)
        p.setReturnMode(id, mode)
        if (ahead) p.tune({ ['audioFx' + a + 'GlueMix']: 100, ['audioFx' + a + 'GlueLookahead']: 1 })
        both.push(await render(p))
      }
      const { p } = song(first)
      if (ahead) p.tune({ ['audioFx' + a + 'GlueMix']: 100, ['audioFx' + a + 'GlueLookahead']: 1 })
      // GlueLookahead is an index. At the end of a file the detector already hears
      // what comes after the song, which is not the same in B and C before the fader.
      const aheadFrames = Math.round(window.aheadSeconds(chain[1].GlueLookahead) * both[0].sampleRate)
      const end = both[0].length - aheadFrames
      out.twins[name + ' ' + mode] = {
        apart: rest(both[0], [both[1]], [], 0, end), 'B again': rest(both[0], [both[2]]), 'C again': rest(both[1], [both[3]]),
        level: rest(both[1], [await render(p)]),
      }
    }

  // Four returns at once add up to the four on their own. Behind the mixer every
  // desk has a tanh guard, which bends the sum by the cube of its level. So add
  // them up once as loud as the song and once 24 dB lower.
  const four = song()
  for (const _ of 'CD') four.p.addReturn()
  const levels = { A: [-6, -60], B: [-60, -9], C: [-3, -60], D: [-12, -12] }
  const send = on => {
    for (const id of four.p.returns) for (const [i, bus] of four.strips.entries())
      four.p.setSend(bus, id, on.includes(id) ? levels[id][i] : -60)
  }
  four.p.setReturnMode('D', 'pre')
  const stem = id => renderTap(four.p, { bus: four.p.returnChannel(id), stage: 'mixer' })
  for (const [size, lower] of [['loud', 0], ['low', 24]]) {
    four.p.tune(Object.fromEntries(four.strips.map(bus => [mixKey(bus, 'Dry'), -12 - lower])))
    // Lower each path once. Post-fader sends already follow the dry faders.
    for (const id of four.p.returns) {
      const level = { A: -10, B: -14, C: -8, D: -12 }[id]
      load(four.p, id, ...eq, level - (four.p.returnMode(id) === 'pre' ? lower : 0))
    }
    const of = async ids => { send(ids); return render(four.p) }
    const none = await of(''), single = [], stems = []
    for (const id of 'ABCD') {
      single.push(await of(id))
      if (id === 'C' || id === 'D') stems.push(await stem(id))
    }
    const all = await of('ABCD')
    out['four ' + size] = {
      dry: peak(none), single: single.map(pcm => rest(pcm, [none])),
      all: spot(all, single, [none, none, none]),
      AB: spot(await of('AB'), single.slice(0, 2), [none]),
      CD: spot(await of('CD'), single.slice(2), [none]),
      stems: (send('ABCD'), [rest(await stem('C'), [stems[0]]), rest(await stem('D'), [stems[1]])]),
    }
  }
  return out
}

/** Play the same desk on a running context and record its output with sample positions. */
async function live({ eq, glue, ids }) {
  const { song, load } = window.desk
  const { MusicTransport } = window
  const { p, strips: [a, b] } = song()
  const probe = ids.length ? undefined : p.addAudioTrack()
  if (probe) p.tune({ [window.mixKey(probe, 'Dry')]: 0, [window.mixKey(probe, 'Pan')]: 0 })
  for (const id of ids) {
    if (!p.returns.includes(id)) p.addReturn()
    load(p, id, ...(id === 'A' || id === 'D' ? glue : eq), id === 'C' ? -6 : -10)
    if (id === 'D') p.setReturnMode(id, 'pre')
    p.setSend(a, id, -6)
    p.setSend(b, id, -9)
  }
  // The export runs at 48 kHz, so the device has to as well.
  const { AudioContext } = window
  window.AudioContext = class extends AudioContext {
    constructor(options) { super({ ...options, sampleRate: 48000 }) }
  }
  const transport = new MusicTransport(p)
  await transport.play()
  if (!transport.playing) throw Error(transport.error || 'Playback failed')
  const ctx = p.audio.context
  const code = `registerProcessor('tape', class extends AudioWorkletProcessor {
    process([input, direct, strip]) {
      if (direct && this.direct === undefined) this.direct = this.edge(direct[0])
      if (strip && this.strip === undefined) this.strip = this.edge(strip[0])
      if (input.length) this.port.postMessage({ at: currentFrame, pcm: input.map(x => x.slice()), direct: this.direct, strip: this.strip })
      return true
    }
    edge(x) {
      if (x) for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > .01) return currentFrame + i
    }
  })`
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
  const tape = new AudioWorkletNode(ctx, 'tape', {
    numberOfInputs: probe ? 3 : 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit',
  })
  const blocks = []
  tape.port.onmessage = e => blocks.push(e.data)
  p.audio.output.connect(tape)
  // Compare simultaneous arrivals on the same render clock. The spare
  // strip has no inserts or sends. Its click ends before the export check.
  // A new buffer here would hide behind the compensation below.
  const tap = probe && p.audio.tap(probe, 'mixer')
  if (probe) {
    const click = ctx.createBufferSource()
    click.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    click.buffer.getChannelData(0)[0] = .1
    click.connect(tape, 0, 1)
    click.connect(p.audio.input(probe))
    tap.node.connect(tape, 0, 2)
    click.start(ctx.currentTime + .25)
  }
  const before = p.audio.timing
  const lap = p.sequence.seconds
  const { origin } = transport.clock
  // The first passes fill the reverb tails. Compare a later one.
  await new Promise(done => setTimeout(done, lap * 5000))
  const { sampleRate } = ctx
  // The export removes the graph delay. Compare it to the same frame at
  // the live output, before the operating system and hardware buffers.
  const { sources, returns, master, underruns, underrunDuration } = p.audio.timing
  const delay = Math.round((sources + returns + master) * sampleRate)
  // A missing counter or a reset cannot establish zero losses.
  const measured = underruns >= before.underruns && underrunDuration >= before.underrunDuration
  const late = measured ? underruns - before.underruns : null
  const lostMs = measured ? 1000 * (underrunDuration - before.underrunDuration) : null
  const { direct, strip } = blocks.at(-1) ?? {}
  const dryFrames = probe ? (Number.isInteger(strip) && Number.isInteger(direct) ? strip - direct : null) : undefined
  if (tap) tap.close()
  transport.stop()
  const seconds = lap * 4
  const pcm = await window.renderSong(p, seconds)
  const from = Math.ceil(3 * lap * 48000), to = pcm.length
  const zero = Math.round(origin * sampleRate)
  const heard = [0, 1].map(() => new Float32Array(to - from).fill(NaN))
  for (const { at, pcm } of blocks) for (let i = 0; i < pcm[0].length; i++) {
    const k = at + i - zero - delay - from
    if (k >= 0 && k < to - from) for (const ear of [0, 1]) heard[ear][k] = (pcm[ear] ?? pcm[0])[i]
  }
  let error = 0, power = 0, missing = 0, top = 0, at = 0
  for (const ear of [0, 1]) heard[ear].forEach((x, i) => {
    const y = pcm.getChannelData(ear)[from + i]
    if (Number.isNaN(x)) missing++
    else {
      error += (x - y) ** 2
      if (Math.abs(x - y) > top) [top, at] = [Math.abs(x - y), i]
      power += y * y
    }
  })
  p.close()
  return { sampleRate, delay, dryFrames, offset: origin * sampleRate - zero, late, lostMs, missing, top, at: at / sampleRate, db: 10 * Math.log10(error / power) }
}

/** One click through the limited way back, on its own. Gives the time of one lap and its levels. */
async function lap() {
  const { audioNodes, returnLoop } = window
  const ctx = new OfflineAudioContext(2, 48000, 48000)
  const target = ctx.createGain(), send = ctx.createGain(), source = ctx.createBufferSource()
  const other = ctx.createGain(), sum = ctx.createChannelMerger(2)
  source.buffer = ctx.createBuffer(1, 1, 48000)
  source.buffer.getChannelData(0)[0] = .2
  send.gain.value = .5
  const nodes = audioNodes(ctx)
  source.connect(target).connect(send).connect(returnLoop(nodes, target).input)
  // A send into another return, which does not come back.
  const across = ctx.createGain()
  across.gain.value = .5
  target.connect(across).connect(returnLoop(nodes, other).input)
  target.connect(sum, 0, 0)
  other.connect(sum, 0, 1)
  sum.connect(ctx.destination)
  source.start()
  const pcm = await ctx.startRendering()
  return [0, 1].map(side => {
    const hits = []
    pcm.getChannelData(side).forEach((x, i) => { if (Math.abs(x) > .02) hits.push([i, x]) })
    return hits
  })
}

/** The first trip through C must arrive on the same sample with and
 * without a send back into C. Use a fresh offline graph on each pass. */
async function firstReturn({ effect, feedback, sendsOnly }) {
  const { MusicProject, SoundMixer, OfflineAudioContext, renderSong, mixKey } = window
  const p = new MusicProject()
  const bus = p.addAudioTrack()
  p.addReturn()
  p.addReturn()
  const values = effect === 'Glue'
    ? { GlueMix: 100, GlueBypass: 0, GlueLookahead: 2, GlueThreshold: 0, GlueColor: 0 }
    : { TapeMix: 50, TapeBypass: 0, TapeHiss: 0 }
  window.desk.load(p, 'C', [effect], values, 0)
  p.setReturnMode('C', 'pre')
  p.setSend(bus, 'C', 0)
  if (feedback) p.setSend('C', 'C', -6)
  p.tune({ [mixKey(bus, 'Dry')]: -60 })
  let group
  if (sendsOnly === 'return') p.routeReturn('C', 'sends')
  if (sendsOnly === 'group') {
    group = p.addAudioTrack()
    p.routeReturn('C', group)
    p.routeStrip(group, 'sends')
    p.setSend(group, 'A', -6)
  }
  const { submix, updateScene } = SoundMixer.prototype
  const { startRendering } = OfflineAudioContext.prototype
  let mix
  try {
    let opened = false, closed = false
    if (group) SoundMixer.prototype.updateScene = function (scene, at, ...args) {
      // Drive a send like a moving lane, closed before the only impulse.
      const open = at < .25
      if (open) opened = true
      else closed = true
      return updateScene.call(this, { ...scene, [mixKey(group, 'TapeA')]: open ? -6 : -60 }, at, ...args)
    }
    SoundMixer.prototype.submix = function (...args) {
      mix = this
      return submix.apply(this, args)
    }
    OfflineAudioContext.prototype.startRendering = function () {
      const click = this.createBufferSource()
      click.buffer = this.createBuffer(1, 1, this.sampleRate)
      click.buffer.getChannelData(0)[0] = .1
      click.connect(mix.input(bus))
      click.start(sendsOnly ? .35 : .25)
      return startRendering.call(this)
    }
    const pcm = await renderSong(p, .5)
    if (sendsOnly) {
      if (group && !(opened && closed)) throw Error('the send never changed')
      return window.desk.peak(pcm)
    }
    const samples = pcm.getChannelData(0)
    let peak = 0
    for (let i = 1; i < samples.length; i++)
      if (Math.abs(samples[i]) > Math.abs(samples[peak])) peak = i
    if (Math.abs(samples[peak]) < 1e-5) throw Error(effect + ' return is silent')
    return peak
  } finally {
    SoundMixer.prototype.submix = submix
    SoundMixer.prototype.updateScene = updateScene
    OfflineAudioContext.prototype.startRendering = startRendering
    p.close()
  }
}

/** All four returns into all four, every send at the top, with effects that add as much level as they can. */
async function runaway({ seconds }) {
  const { song, load } = window.desk
  const { mixKey, renderSong } = window
  const { p, strips: [a, b] } = song()
  for (const _ of 'CD') p.addReturn()
  const loud = [['EQ', 'Glue'], { EqTrim: 12, EqBGain: 12, EqDGain: 12, EqEGain: 12, GlueMix: 100, GlueThreshold: 0, GlueRange: 0, GlueMakeup: 12 }]
  for (const id of p.returns) {
    load(p, id, ...loud, id < 'C' ? 0 : 6)
    p.setReturnMode(id, 'post')
    for (const bus of [a, b]) p.setSend(bus, id, 6)
    for (const to of p.returns) p.setSend(id, to, 0)
  }
  p.tune({ [mixKey(a, 'Dry')]: 6, [mixKey(b, 'Dry')]: 6 })
  const out = {}
  for (const id of ['C', 'D']) {
    // The tap sits before the Master, whose own limiter would hide a runaway.
    const pcm = await renderSong(p, seconds, { bus: p.returnChannel(id), stage: 'mixer' })
    const parts = 12, size = Math.floor(pcm.length / parts)
    out[id] = Array.from({ length: parts }, (_, i) => {
      let top = 0
      for (const ear of [0, 1]) for (const x of pcm.getChannelData(ear).subarray(i * size, (i + 1) * size)) {
        if (!Number.isFinite(x)) return NaN
        top = Math.max(top, Math.abs(x))
      }
      return top
    })
  }
  // Without the sends between the returns, for comparison.
  for (const from of p.returns) for (const to of p.returns) p.enableSend(from, to, false)
  const plain = await renderSong(p, seconds / 12, { bus: p.returnChannel('C'), stage: 'mixer' })
  out.plain = window.desk.peak(plain)
  p.close()
  return out
}

/** What solo leaves of tracks and returns, and a return that plays through a track. */
async function solos({ eq }) {
  const { song, load, peak, rest, render } = window.desk
  const { mixKey } = window
  const { p, strips: [a, b] } = song()
  p.tune({ [mixKey(a, 'Dry')]: -30, [mixKey(b, 'Dry')]: -30 })
  p.addReturn()
  load(p, 'C', ...eq, -30)
  p.setReturnMode('C', 'pre')
  p.setSend(a, 'C', -3)
  const C = p.returnChannel('C')
  const both = await render(p)
  p.tune({ [mixKey(C, 'Solo')]: 1 })
  const only = await render(p)
  p.tune({ [mixKey(C, 'Solo')]: 0, [mixKey(C, 'Mute')]: 1 })
  const dry = await render(p)
  p.tune({ [mixKey(C, 'Mute')]: 0, [mixKey(a, 'Solo')]: 1 })
  const track = await render(p)
  p.tune({ [mixKey(a, 'Solo')]: 0, [mixKey(b, 'Mute')]: 1 })
  const muted = await render(p)
  p.tune({ [mixKey(b, 'Mute')]: 0 })
  const out = { wet: peak(only), 'solo return': rest(only, [both], [dry]), 'solo track': rest(track, [muted]) }
  // Through an empty track with nothing on it a return sounds the same.
  const c = p.addAudioTrack()
  p.routeReturn('C', c)
  out.through = rest(await render(p), [both])
  p.tune({ [mixKey(C, 'Solo')]: 1 })
  out['through, solo return'] = rest(await render(p), [only])
  p.tune({ [mixKey(C, 'Solo')]: 0, [mixKey(a, 'Solo')]: 1 })
  out['through, solo track'] = rest(await render(p), [muted])
  p.tune({ [mixKey(a, 'Solo')]: 0 })
  p.routeReturn('C', 'sends')
  out['sends only'] = rest(await render(p), [dry])
  // Heard only by way of B.
  load(p, 'B', ...eq, 0)
  const before = await render(p)
  p.enableSend('C', 'B')
  p.setSend('C', 'B', 0)
  out['by way of B'] = rest(await render(p), [before])
  p.removeReturn('C')
  out.removed = rest(await render(p), [before])
  p.close()
  return out
}

/** Stop in the middle of a loop that would go on forever. */
async function stopped() {
  const { song, load } = window.desk
  const { MusicTransport } = window
  const { p, strips: [a] } = song()
  p.addReturn()
  load(p, 'C', ['EQ'], { EqBGain: 12, EqDGain: 12 }, 6)
  p.setSend(a, 'C', 0)
  p.setSend('C', 'C', 0)
  const transport = new MusicTransport(p)
  await transport.play()
  if (!transport.playing) throw Error(transport.error || 'Playback failed')
  const { context } = p.audio
  const meter = context.createAnalyser()
  meter.fftSize = 32768
  p.audio.output.connect(meter)
  const wait = seconds => new Promise(done => setTimeout(done, seconds * 1000))
  const top = () => {
    const x = new Float32Array(meter.fftSize)
    meter.getFloatTimeDomainData(x)
    return x.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
  }
  await wait(3)
  const playing = top()
  transport.stop()
  await wait(2.5)
  // A meter keeps its last reading when its device is closed, so look at the clock too.
  const { state, currentTime } = context
  await wait(.3)
  const running = context.currentTime > currentTime
  const after = running ? top() : 0
  p.close()
  return { playing, state, running, after }
}

const browser = await launchChrome({ ...quiet, args: [...(quiet.args ?? []), '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
try {
  const page = await soundPage(browser, await bundle(`
    import { MusicHistory } from '@waterfallmusic/sdk/history'
    import { MusicDocuments } from '@waterfallmusic/sdk/documents'
    import { MusicProject } from '@waterfallmusic/sdk/project'
    import { MusicTransport, renderSong, renderStrips, renderTap } from '@waterfallmusic/sdk/transport'
    import { aheadSeconds } from '@waterfallsim/studio/scene/glue-design'
    import { mixKey } from '@waterfallsim/studio/scene/mixer'
    import { returnLoop } from '@waterfallsim/studio/scene/return-loop'
    import { audioNodes } from '@waterfallsim/sdk/audio/nodes'
    import { SoundMixer } from '@waterfallsim/studio/scene/sound-morph'
    window.SoundMixer = SoundMixer
    Object.assign(window, { aheadSeconds, MusicHistory, MusicDocuments, MusicProject, MusicTransport, renderSong, renderStrips, renderTap, mixKey, returnLoop, audioNodes })`))
  await page.evaluate(setup)
  for (const effect of ['Glue', 'Tape']) {
    const frame = await page.evaluate(firstReturn, { effect, feedback: false })
    for (const sendsOnly of ['return', 'group']) {
      const peak = await page.evaluate(firstReturn, { effect, sendsOnly })
      assert.ok(peak < 1e-5, effect + ' leaked through Sends Only ' + sendsOnly + ' at ' + peak)
    }
    for (let n = 0; n < 8; n++) {
      const at = await page.evaluate(firstReturn, { effect, feedback: true })
      assert.equal(at, frame, effect + ' feedback moved the attack on pass ' + n)
    }
  }
  const [click, across] = await page.evaluate(lap)
  console.log('one lap', JSON.stringify(click.slice(0, 4)), 'to another return', JSON.stringify(across.slice(0, 2)))
  const solo = await page.evaluate(solos, { eq })
  console.log('solo', JSON.stringify(solo))
  const loop = await page.evaluate(runaway, { seconds: 120 })
  console.log('at the top', JSON.stringify(loop))
  const quietly = await page.evaluate(stopped)
  console.log('stop', JSON.stringify(quietly))
  // 128 samples, or 2.7 ms, are the least that Web Audio can play a loop with.
  assert.deepEqual(click.slice(0, 3).map(([at]) => at), [0, 128, 256])
  assert.ok(Math.abs(click[1][1] / click[0][1] - .5) < .01, 'a quiet send passes the limiter unchanged')
  assert.equal(across[0][0], 0, 'a send that does not come back is not late')
  assert.ok(solo.wet > .0002, 'the return is silent')
  // The guard behind the mixer bends the sum a little, so allow 1% of the return.
  for (const [name, x] of Object.entries(solo))
    if (name === 'by way of B') assert.ok(x > solo.wet * .1, name)
    else if (name !== 'wet') assert.ok(x < solo.wet * .01, name + ': ' + x)
  for (const id of ['C', 'D']) {
    assert.ok(loop[id].every(Number.isFinite), 'not a number')
    // The first part fills up. After that nothing grows any more.
    assert.ok(Math.max(...loop[id].slice(6)) < Math.max(...loop[id].slice(1, 6)) * 1.1, id + ' keeps growing')
  }
  assert.ok(quietly.playing > .01, 'the loop is silent')
  assert.equal(quietly.after, 0, 'the loop goes on after Stop')
  assert.equal(quietly.state, 'closed', 'the next Play could wake the old loop')
  if (process.argv.includes('loops')) {
    await browser.close()
    process.exit(0)
  }
  const out = await page.evaluate(exports, { reverb, eq, glue })
  console.log(JSON.stringify(out, null, 1))
  const played = {}
  for (const ids of ['', 'AB', 'ABCD', '']) {
    const take = await page.evaluate(live, { eq, glue, ids: [...ids] })
    played[ids || (played.dry ? 'dry again' : 'dry')] = take
    console.log('live', ids || 'without returns', JSON.stringify(take))
    if (!ids) assert.equal(take.dryFrames, 0, 'a dry strip must pass the click in the same sample')
    if (process.argv.includes('--no-underruns')) {
      assert.equal(take.late, 0, 'underrun count missing or increased')
      assert.equal(take.lostMs, 0, 'underrun duration missing or increased')
    }
  }
  assert.ok(out.peak > .005 && out.peak < .2, 'the song plays below the limiter')
  assert.equal(out.repeat, 0)
  assert.equal(out.empty, 0, 'an empty return adds a dry copy')
  assert.ok(out.wet > .001 && out.stem > .001, 'return C is silent')
  assert.equal(out.removed, 0)
  assert.equal(out.undone, 0)
  assert.equal(out.alone.files, 2)
  assert.ok(out.alone.peak > .0002 && out.alone.rest < out.alone.peak * .01, 'tracks exported alone lose return C')
  for (const [name, twin] of Object.entries(out.twins)) {
    assert.ok(twin.level > .0002, name + ' is silent')
    if (!name.startsWith('reverb')) assert.equal(twin.apart, 0, name + ': C differs from B')
  }
  for (const four of [out['four loud'], out['four low']]) {
    assert.deepEqual(four.stems, [0, 0], 'C or D changes when the other returns play')
    for (const [i, level] of four.single.entries())
      assert.ok(level > four.dry * .01, 'return ' + 'ABCD'[i] + ' is silent (' + level + ', dry ' + four.dry + ')')
  }
  const { all, single } = out['four low']
  assert.ok(all[0] < Math.min(...single) * .01, 'four returns do not add up')
  for (const [ids, { missing, db }] of Object.entries(played)) {
    assert.equal(missing, 0)
    assert.ok(db < -60, 'live playback differs from the export with ' + (ids || 'no returns'))
  }
} finally {
  await browser.close()
}
