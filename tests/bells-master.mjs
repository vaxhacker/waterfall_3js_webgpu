// node tests/bells-master.mjs
// Start with the instrument, not an injected wire. The scheduled glass
// strike and the forge impact share a strip but take different routes to it.
import './background.mjs'
import assert from 'node:assert/strict'
import { launchChrome } from './launch-chrome.mjs'
import { quiet, soundPage } from '../build/sound-levels.mjs'

async function render({ key, path, master, patch }) {
  const { alone, SoundMixer } = window
  const rate = 48000, seconds = 1.5
  // Reset the strike, pan and reverb sequence for every comparison.
  const random = Math.random
  let seed = 911
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const ctx = new OfflineAudioContext(2, rate * seconds, rate)
  const mixer = new SoundMixer(ctx)
  try {
    const settings = alone(key, {
      audioLevel: 35, audioTempo: 120, audioHumanize: 0, audioBellWidth: 0,
      audioMixBellsDry: -60, audioMixBellsTapeA: -60, audioMixBellsTapeB: -60,
      ...(path && { [`audioMixBells${path}`]: 0 }),
      audioTapeALevel: 0, audioTapeBLevel: 0, audioReturnEchoBeats: 2,
      audioReturnEchoBypass: 0, audioReturnReverbBypass: 0, audioLimiterBypass: 1,
      effectChains: { Bells: [], TapeA: [], TapeB: [], Master: master },
      ...patch,
    }, 65)
    async function tick(i) {
      const scene = key === 'audioHammer' ? {
        ...settings, routes: { audioHammerStrike: 16 }, chainLanes: { audioHammerStrike: 49 },
        audioHammerStrike: i === 1 ? 100 : 0,
      } : settings
      mixer.updateScene(scene, i / 10)
      mixer.schedule(i / 10)
      await mixer.ready
    }
    await tick(0)
    const steps = []
    for (let i = 1; i < seconds * 10; i++) {
      steps.push(ctx.suspend(i / 10).then(() => tick(i)).finally(() => ctx.resume()))
    }
    const [pcm] = await Promise.all([ctx.startRendering(), ...steps])
    let sum = 0, peak = 0
    for (let ear = 0; ear < 2; ear++) {
      for (const x of pcm.getChannelData(ear)) {
        sum += x * x
        peak = Math.max(peak, Math.abs(x))
      }
    }
    if (!Number.isFinite(sum) || peak > 1) throw Error(`Bad output ${key} ${path} ${peak}`)
    return { peak, rms: Math.sqrt(sum / (2 * pcm.length)) }
  } finally {
    mixer.close()
    Math.random = random
  }
}

const browser = await launchChrome({ ...quiet, args: [...quiet.args, '--disable-gpu'] })
try {
  const page = await soundPage(browser, `
    import { alone } from './build/ready-sounds.mjs'
    import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
    Object.assign(window, { alone, SoundMixer })
  `)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  for (const key of ['audioBells', 'audioHammer']) {
    const off = await page.evaluate(render, { key, master: [] })
    assert.ok(off.peak < 1e-7, `${key} leaked with all three paths closed`)
    for (const path of ['Dry', 'TapeA', 'TapeB']) {
      const measure = (master, patch = {}) => page.evaluate(render, { key, path, master, patch })
      const dry = await measure([])
      const db = result => 20 * Math.log10(result.rms / dry.rms)
      // Test both sides of the scene crossfader. EQ normally lives
      // on the deck, while UNDERTOW is shared by both decks.
      const eq = await measure(['EQ'], { audioEqBypass: 0, audioEqMix: 100, audioEqTrim: -12 })
      const trim = { audioFxMasterTowMix: 100, audioFxMasterTowTrim: -60 }
      const bypass = await measure(['UNDERTOW'], { ...trim, audioFxMasterTowBypass: 1 })
      const muted = await measure(['UNDERTOW'], { ...trim, audioFxMasterTowBypass: 0 })
      const level = await measure([], { audioLevel: 0 })
      const id = `${key} ${path}`
      console.log(JSON.stringify({ key, path, dry, eq, eqDb: db(eq), bypass, bypassDb: db(bypass), muted, level }))
      assert.ok(dry.rms > 1e-6, `${id} no signal`)
      assert.ok(Math.abs(db(eq) + 12) < .2, `${id} EQ attenuation`)
      assert.ok(Math.abs(db(bypass)) < .1, `${id} bypass`)
      assert.ok(muted.peak < 1e-7, `${id} escaped the Master insert`)
      assert.ok(level.peak < 1e-7, `${id} escaped the Master level`)
      if (path === 'Dry') {
        // This switch is implemented by the strip, outside the filter kernel.
        const low = { audioFxMasterVentShapeA: 2, audioFxMasterVentHzA: 60,
          audioFxMasterVentShapeB: 0, audioFxMasterVentSweep: 0, audioFxMasterVentMix: 100 }
        const vent = await measure(['FUMAR0LE'], { ...low, audioFxMasterVentBypass: 0 })
        const skipped = await measure(['FUMAR0LE'], { ...low, audioFxMasterVentBypass: 1 })
        const blend = await measure(['FUMAR0LE'], { ...low, audioFxMasterVentMix: 0 })
        console.log(JSON.stringify({ key, ventDb: db(vent), ventBypassDb: db(skipped), ventDryDb: db(blend) }))
        assert.ok(Math.abs(db(blend)) < .1, `${id} FUMAR0LE dry`)
        assert.ok(db(vent) < -3 && Math.abs(db(skipped)) < .1, `${id} FUMAR0LE bypass`)
      }
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
