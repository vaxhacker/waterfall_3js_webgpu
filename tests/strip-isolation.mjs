// End-to-end counterpart to routing-matrix.mjs. Render each instrument
// alone and check that no other input strip receives its signal.
import './background.mjs'
import assert from 'node:assert/strict'
import { launchChrome } from './launch-chrome.mjs'
import { quiet, soundPage } from '../build/sound-levels.mjs'

async function render({ key, id, ear }) {
  const { alone, SoundMixer, mixerBuses } = window
  const rate = 32000, seconds = 5
  let seed = 911
  const random = Math.random
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const ctx = new OfflineAudioContext(mixerBuses.length + 1, rate * seconds, rate)
  ctx.destination.channelInterpretation = 'discrete'
  const mixer = new SoundMixer(ctx)
  const settings = alone(key, {
    audioLevel: 35, audioTempo: 120, audioMacawChance: 100, birds: 2,
    audioFireRate: 3, audioDensity: 14, audioPadEnter: 0, audioHumanize: 0,
  }, 65)
  const tick = async i => {
    if (key === 'audioHammer' || key === 'audioMacaw') {
      const strike = key + 'Strike'
      settings.routes = { [strike]: 1 }
      settings[strike] = i === 1 ? 100 : 0
    }
    mixer.update(13.6, 10, settings, i / 10)
    mixer.schedule(i / 10)
    await mixer.ready
  }
  try {
    await tick(0)
    const deck = mixer.voices.find(Boolean)
    // Web Audio allows 32 channels. Capture the matching speaker on
    // each ear's pass to leave the other 31 for the pre-insert taps.
    const join = ctx.createChannelMerger(mixerBuses.length + 1)
    join.connect(ctx.destination)
    const masterPair = ctx.createChannelSplitter(2)
    mixer.output.disconnect(ctx.destination)
    mixer.output.connect(masterPair)
    masterPair.connect(join, ear, 0)
    // Inspect both ears in separate passes. Mixing to mono can hide
    // leakage from a source with opposite polarities on the two sides.
    mixerBuses.forEach(({ id }, i) => {
      const split = ctx.createChannelSplitter(2)
      deck.inputs[id].connect(split)
      split.connect(join, ear, i + 1)
    })
    const steps = []
    for (let i = 1; i < seconds * 10; i++) {
      steps.push(ctx.suspend(i / 10).then(() => tick(i)).finally(() => ctx.resume()))
    }
    const [pcm] = await Promise.all([ctx.startRendering(), ...steps])
    const peak = i => {
      let top = 0
      for (const sample of pcm.getChannelData(i)) top = Math.max(top, Math.abs(sample))
      if (!Number.isFinite(top)) throw Error(`Invalid sample in channel ${i}`)
      return top
    }
    const levels = mixerBuses.map(({ id }, i) => [id, peak(i + 1)])
    const intended = levels.find(([bus]) => bus === id)[1]
    const leaks = levels.filter(([bus, value]) => bus !== id && value > 1e-6)
    const master = peak(0)
    return { id, key, intended, master, leaks }
  } finally {
    mixer.close()
    Math.random = random
  }
}

// Jump while the previous deck is still fading, then let the last choice
// settle. Read the same rack taps throughout, including its silent spans.
async function cuts(rate) {
  const { alone, SoundMixer } = window
  const recording = (take, dry) => alone('audioField', {
    audioFieldTake: take, audioMixFieldDry: dry, audioMixFieldTapeA: -60, audioMixFieldTapeB: -60,
    audioFieldRigEnable: 1, audioFieldRigMix: 100, audioFieldMic1Model: 5,
  }, 60)
  const a = recording(7, 0), b = recording(8, -12), c = recording(9, -6)
  const tone = alone('audioCarrier', { audioCarrierHz: 310 }, 45)
  const ctx = new OfflineAudioContext(2, 6 * rate, rate)
  const mixer = new SoundMixer(ctx), output = mixer.output
  const changes = new Map([[0, a], [25, b], [26, c], [27, tone], [50, b], [75, c], [100, tone], [125, a]])
  const checks = []
  let scene
  async function tick(i) {
    if (changes.has(i)) {
      const next = changes.get(i)
      if (scene) mixer.jump(scene, next)
      scene = next
    }
    mixer.update(13.6, 10, scene, i / 25)
    mixer.schedule(i / 25)
    await mixer.ready
    if (output !== mixer.output) throw Error('Lost output on a cut')
    const read = (id, stage) => [...mixer.meterLevels(id, stage)]
    const source = read('Field', 'Source'), channel = read('Field', 'Channel')
    const strip = read('Field'), carrier = read('Carrier'), master = read('Master')
    if (i % 25 === 24) checks.push({
      take: mixer.readField()?.take, source, channel, strip, carrier, master,
    })
  }
  try {
    await tick(0)
    const edits = []
    for (let i = 1; i < 150; i++)
      edits.push(ctx.suspend(i / 25).then(() => tick(i)).finally(() => ctx.resume()))
    const [pcm] = await Promise.all([ctx.startRendering(), ...edits])
    for (const [i, row] of checks.entries()) {
      const end = Math.floor((i + .96) * rate)
      row.peak = [0, 1].map(ear => {
        const signal = pcm.getChannelData(ear).subarray(end - Math.floor(rate / 10), end)
        return Math.max(...signal.map(Math.abs))
      })
    }
    return checks
  } finally {
    mixer.close()
  }
}

async function checkCuts(page, rate) {
  const rows = await page.evaluate(cuts, rate)
  const takes = [7, 0, 8, 9, 0, 7]
  const gains = [0, null, -12, -6, null, 0]
  assert.equal(rows.length, takes.length)
  for (const [i, row] of rows.entries()) {
    const label = JSON.stringify({ rate, i, row })
    for (const ear of [0, 1]) {
      assert.ok(row.master[ear] > .001 && row.peak[ear] > .001, label)
      if (takes[i]) {
        assert.equal(row.take, takes[i], label)
        assert.equal(row.carrier[ear], 0, label)
        assert.ok(row.source[ear] > .001 && row.channel[ear] > .001, label)
        const change = 20 * Math.log10(row.strip[ear] / row.channel[ear])
        assert.ok(Math.abs(change - gains[i]) < .05, label)
      } else {
        assert.ok(row.carrier[ear] > .001, label)
        for (const tap of [row.source, row.channel, row.strip]) assert.equal(tap[ear], 0, label)
      }
    }
  }
  console.log(rate, 'Hz · rapid cuts, rack levels and restoration passed')
}

const browser = await launchChrome(quiet)
try {
  const page = await soundPage(browser, `
    import { alone } from './build/ready-sounds.mjs'
    import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
    import { mixerBuses } from './packages/waterfall-core/src/sim/mixer'
    Object.assign(window, { alone, SoundMixer, mixerBuses })
  `)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const sources = await page.evaluate(() => window.mixerBuses.flatMap(({ id, sources }) => sources.map(key => ({ key, id }))))
  assert.equal(new Set(sources.map(s => s.key)).size, sources.length)
  const failed = []
  for (const source of sources) {
    const left = await page.evaluate(render, { ...source, ear: 0 })
    const right = await page.evaluate(render, { ...source, ear: 1 })
    const leaks = [...left.leaks, ...right.leaks]
    const master = [left.master, right.master]
    const inputs = [left.intended, right.intended]
    console.log(JSON.stringify({ ...source, inputs, master, leaks }))
    if (leaks.length || Math.min(...inputs) <= .00001 || master.some(value => value <= .00001 || value > 1))
      failed.push(source.key)
  }
  for (const rate of [32000, 44100, 48000]) await checkCuts(page, rate)
  assert.deepEqual(errors, [])
  assert.deepEqual(failed, [])
  console.log(sources.length, 'sources isolated')
} finally {
  await browser.close()
}
