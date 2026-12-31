// Four returns through the real effects, in an export and on a running desk.
// Chrome renders without speakers. Run with node tests/sdk-music-returns-browser.mjs
import './background.mjs'
import assert from 'node:assert/strict'
import { launchChrome } from './launch-chrome.mjs'
import { quiet, soundPage } from '../build/sound-levels.mjs'

function setup() {
  const { MusicProject, mixKey, renderSong } = window
  /** Two instruments on two strips, quiet enough to stay clear of the master limiter. */
  function song() {
    const p = new MusicProject()
    const strips = [p.addAudioTrack(), p.addAudioTrack()]
    const tracks = [p.addMidiTrack(), p.addMidiTrack()]
    p.receive('Wf33', tracks[0])
    p.sequence.editChain(tracks[1], { add: 'rainweir' })
    tracks.forEach((n, i) => {
      p.routeAudio(n, strips[i])
      for (const step of [1, 6, 11]) p.sequence.setStep(n, step + i, { note: 50 + step + 7 * i, velocity: 90 })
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
  const rest = (a, less, more = []) => {
    let top = 0
    for (const ear of [0, 1]) for (let i = 0; i < a.length; i++) {
      let x = a.getChannelData(ear)[i]
      for (const b of less) x -= b.getChannelData(ear)[i]
      for (const b of more) x += b.getChannelData(ear)[i]
      top = Math.max(top, Math.abs(x))
    }
    return top
  }
  window.desk = { song, load, peak, rest, render: p => renderSong(p, p.sequence.seconds) }
}

const reverb = [['Reverb'], { ReverbMix: 100 }]
const glue = [['Glue'], { GlueMix: 100, GlueLookahead: 2, GlueThreshold: -40, GlueRatio: 4, GlueMakeup: 6 }]

async function exports({ reverb, glue }) {
  const { song, load, peak, rest, render } = window.desk
  const { mixKey, renderTap } = window
  const out = {}
  const { p, strips: [a, b] } = song()
  const dry = await render(p)
  out.peak = peak(dry)
  out.repeat = rest(dry, [await render(p)])

  // An empty return stays silent, and a removed one leaves nothing.
  p.addReturn()
  p.setSend(a, 'C', 0)
  out.empty = rest(await render(p), [dry])
  load(p, 'C', ...reverb)
  const wet = await render(p)
  out.wet = rest(wet, [dry])
  p.removeReturn('C')
  out.removed = rest(await render(p), [dry])
  p.undoRemoveTrack()
  out.undone = rest(await render(p), [wet])
  out.stem = peak(await renderTap(p, { bus: p.returnChannel('C'), stage: 'mixer' }))

  // C with the settings of B has to sound like B, also when effects look ahead.
  out.twins = {}
  for (const [name, chain, ahead] of [['reverb', reverb, false], ['glue', glue, false], ['reverb after look-ahead', reverb, true], ['glue after look-ahead', glue, true]])
    for (const mode of ['pre', 'post']) {
      const both = []
      for (const id of ['B', 'C']) {
        const { p, strips: [a] } = song()
        if (id === 'C') p.addReturn()
        load(p, id, ...chain)
        p.setSend(a, id, -3)
        p.setReturnMode(id, mode)
        if (ahead) p.tune({ ['audioFx' + a + 'GlueMix']: 100, ['audioFx' + a + 'GlueLookahead']: 1 })
        both.push(await render(p))
      }
      out.twins[name + ' ' + mode] = [rest(both[0], [both[1]]), rest(both[1], [dry])]
    }

  // Four returns at once add up to the four on their own.
  const four = song()
  for (const _ of 'CD') four.p.addReturn()
  for (const id of four.p.returns) load(four.p, id, ...reverb, { A: -10, B: -14, C: -8, D: -12 }[id])
  const levels = { A: [-6, -60], B: [-60, -9], C: [-3, -60], D: [-12, -12] }
  const send = on => {
    for (const id of four.p.returns) four.strips.forEach((bus, i) => four.p.setSend(bus, id, on.includes(id) ? levels[id][i] : -60))
  }
  four.p.setReturnMode('D', 'pre')
  send('')
  const none = await render(four.p)
  const single = []
  for (const id of 'ABCD') {
    send(id)
    single.push(await render(four.p))
  }
  send('ABCD')
  const all = await render(four.p)
  out.single = single.map(pcm => rest(pcm, [none]))
  out.sum = rest(all, single, [none, none, none])
  return out
}

/** Play the same desk on a running context and record its output with sample positions. */
async function live({ reverb, glue }) {
  const { song, load, render } = window.desk
  const { MusicTransport } = window
  const { p, strips: [a, b] } = song()
  for (const _ of 'CD') p.addReturn()
  load(p, 'A', ...glue, -10)
  load(p, 'B', ...reverb, -10)
  load(p, 'C', ...reverb, -6)
  load(p, 'D', ...glue, -10)
  p.setReturnMode('D', 'pre')
  for (const id of p.returns) {
    p.setSend(a, id, -6)
    p.setSend(b, id, -9)
  }
  const transport = new MusicTransport(p)
  await transport.play()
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
  let error = 0, power = 0, missing = 0
  for (const ear of [0, 1]) heard[ear].forEach((x, i) => {
    const y = pcm.getChannelData(ear)[from + i]
    if (Number.isNaN(x)) missing++
    else {
      error += (x - y) ** 2
      power += y * y
    }
  })
  p.close()
  return { sampleRate, offset: origin * sampleRate - zero, late, missing, db: 10 * Math.log10(error / power) }
}

const browser = await launchChrome({ ...quiet, args: [...(quiet.args ?? []), '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
try {
  const page = await soundPage(browser, `
    import { MusicProject } from './examples/mixer/waterfallmusic/project'
    import { MusicTransport, renderSong, renderTap } from './examples/mixer/waterfallmusic/transport'
    import { mixKey } from './src/sim/mixer'
    Object.assign(window, { MusicProject, MusicTransport, renderSong, renderTap, mixKey })`)
  await page.evaluate(setup)
  const out = await page.evaluate(exports, { reverb, glue })
  console.log(JSON.stringify(out))
  assert.ok(out.peak > .005 && out.peak < .2, 'the song plays below the limiter')
  assert.equal(out.repeat, 0)
  assert.equal(out.empty, 0, 'an empty return adds a dry copy')
  assert.ok(out.wet > .001 && out.stem > .001, 'return C is silent')
  assert.equal(out.removed, 0)
  assert.equal(out.undone, 0)
  for (const [name, [difference, level]] of Object.entries(out.twins)) {
    assert.ok(level > .001, name + ' is silent')
    assert.ok(difference < level * 1e-3, `${name}: C differs from B by ${difference} of ${level}`)
  }
  for (const level of out.single) assert.ok(level > .0005, 'a return is silent')
  assert.ok(out.sum < Math.min(...out.single) * .02, 'four returns do not add up')
  const played = await page.evaluate(live, { reverb, glue })
  console.log(JSON.stringify(played))
  assert.equal(played.missing, 0)
  assert.ok(played.db < -60, 'live playback differs from the export')
} finally {
  await browser.close()
}
