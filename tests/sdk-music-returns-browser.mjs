// Four returns through the real effects, in an export and on a running desk.
// Chrome renders without speakers. Run with node tests/sdk-music-returns-browser.mjs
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
  const { MusicProject, mixKey, renderSong } = window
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
  const rest = (a, less, more = [], from = 0) => {
    let top = 0
    for (const ear of [0, 1]) for (let i = from; i < a.length; i++) {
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
  const { p, strips: [a, b] } = song()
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
  p.removeReturn('C')
  out.removed = rest(await render(p), [dry])
  p.undoRemoveTrack()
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
      out.twins[name + ' ' + mode] = {
        apart: rest(both[0], [both[1]]), 'B again': rest(both[0], [both[2]]), 'C again': rest(both[1], [both[3]]),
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
    // The send to C is post and falls with the faders already.
    for (const id of four.p.returns) load(four.p, id, ...eq, { A: -10 - lower, B: -14 - lower, C: -8, D: -12 - lower }[id])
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
  const { song, load, render } = window.desk
  const { MusicTransport } = window
  const { p, strips: [a, b] } = song()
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
    process([input]) { if (input.length) this.port.postMessage({ at: currentFrame, pcm: input.map(x => x.slice()) }); return true }
  })`
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
  const tape = new AudioWorkletNode(ctx, 'tape', { numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit' })
  const blocks = []
  tape.port.onmessage = e => blocks.push(e.data)
  p.audio.output.connect(tape)
  const lap = p.sequence.seconds
  const { origin } = transport.clock
  // The first passes fill the reverb tails. Compare a later one.
  await new Promise(done => setTimeout(done, lap * 5000))
  const { sampleRate } = ctx
  const late = ctx.playbackStats?.underrunEvents ?? 0
  transport.stop()
  const seconds = lap * 4
  const pcm = await window.renderSong(p, seconds)
  const from = Math.ceil(3 * lap * 48000), to = pcm.length
  const zero = Math.round(origin * sampleRate)
  const heard = [0, 1].map(() => new Float32Array(to - from).fill(NaN))
  for (const { at, pcm } of blocks) for (let i = 0; i < pcm[0].length; i++) {
    const k = at + i - zero - from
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
  return { sampleRate, offset: origin * sampleRate - zero, late, missing, top, at: at / 48000, db: 10 * Math.log10(error / power) }
}

const browser = await launchChrome({ ...quiet, args: [...(quiet.args ?? []), '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
try {
  const page = await soundPage(browser, await bundle(`
    import { MusicProject } from '@waterfallmusic/sdk/project'
    import { MusicTransport, renderSong, renderStrips, renderTap } from '@waterfallmusic/sdk/transport'
    import { mixKey } from '@waterfallsim/studio/scene/mixer'
    Object.assign(window, { MusicProject, MusicTransport, renderSong, renderStrips, renderTap, mixKey })`))
  await page.evaluate(setup)
  const out = await page.evaluate(exports, { reverb, eq, glue })
  console.log(JSON.stringify(out, null, 1))
  const played = {}
  for (const ids of ['', 'AB', 'ABCD', '']) {
    played[ids] = await page.evaluate(live, { eq, glue, ids: [...ids] })
    console.log('live', ids || 'without returns', JSON.stringify(played[ids]))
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
    for (const level of four.single) assert.ok(level > four.dry * .01, 'a return is silent')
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
