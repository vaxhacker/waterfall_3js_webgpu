// Compare browser output delivery against a trivial source on the same
// host. Run in an isolated Chrome profile. No microphone permission needed.
import './background.mjs'
import { launchChrome } from './launch-chrome.mjs'
import assert from 'node:assert/strict'
import { quiet, soundPage } from '../build/sound-levels.mjs'

const browser = await launchChrome(quiet)
try {
  const page = await soundPage(browser, `
    import { alone } from './build/ready-sounds.mjs'
    import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
    import { playbackStats, playbackLatency } from './packages/waterfall-core/src/sim/audio-playback'
    import { moveMic, sceneIR } from './packages/waterfall-core/src/sim/field-mic-design'
    import { areaResponse } from './packages/waterfall-core/src/sim/environmental-acoustics'
    window.delivery = { alone, SoundMixer, playbackLatency, playbackStats, moveMic, sceneIR, areaResponse }
  `)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const reports = []
  const extra = process.argv.includes('--extra-schedule')
  const modes = process.argv.includes('--compare')
    ? ['tone', 'original', 'still', 'moving-scene', 'moving']
    : ['tone', 'still', 'moving']
  if (process.argv.includes('--reverse')) modes.reverse()
  for (const fallback of [false, true]) for (const mode of modes) {
    const report = await page.evaluate(async ({ mode, fallback, extra }) => {
      const { alone, SoundMixer, playbackLatency, playbackStats, moveMic, sceneIR, areaResponse } = window.delivery
      const rig = mode !== 'original'
      const impulse = rig && mode !== 'moving-scene'
      const hint = playbackLatency(navigator.hardwareConcurrency, fallback)
      const ctx = new AudioContext({ latencyHint: hint, sampleRate: 48000 })
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      const meter = ctx.createAnalyser()
      const samples = new Float32Array(meter.fftSize)
      let mixer, source, timer, moves = 0
      try {
        await ctx.resume()
        if (mode === 'tone') {
          source = ctx.createOscillator()
          const gain = ctx.createGain()
          gain.gain.value = .05
          source.connect(gain).connect(ctx.destination)
          gain.connect(meter)
          source.start()
        } else {
          mixer = new SoundMixer(ctx)
          mixer.output.connect(meter)
          let scene = alone('audioField', { audioFieldTake: 7, audioFieldRigMix: 100, audioFieldRigEnable: +rig,
            audioFieldRigListen: 1, audioFieldMic1Model: 5, audioFieldRigSpace: impulse ? sceneIR : 0, audioFieldRigWet: 40 }, 65)
          const area = areaResponse(scene)
          const update = () => {
            const time = ctx.currentTime
            if (mode.startsWith('moving')) {
              const move = moveMic(1, .5 + .49 * Math.sin(6 * time), .5 + .46 * Math.cos(4 * time), scene.audioFieldMic1Rail)
              scene = { ...scene, ...move }
              moves++
            }
            mixer.update(13.6, 10, scene, time, area)
            // A live deck schedules itself every 40 ms. Optionally stress it
            // with an additional refill at every pointer update.
            if (extra) mixer.schedule(time)
          }
          update()
          await mixer.ready
          timer = setInterval(update, 16)
        }
        await wait(1200)
        const before = playbackStats(ctx), start = ctx.currentTime
        const deadline = performance.now() + 10000
        let quietest = Infinity, polls = 0
        do {
          await wait(100)
          meter.getFloatTimeDomainData(samples)
          let peak = 0
          for (const v of samples) peak = Math.max(peak, Math.abs(v))
          quietest = Math.min(quietest, peak)
          polls++
        } while (performance.now() < deadline)
        const after = playbackStats(ctx)
        const field = mixer?.readField()
        if (mixer && (field?.take !== 7 || field.unavailable || field.source?.impulse !== impulse ||
          field.source.room !== (rig ? 'active' : 'off'))) throw Error(`Unexpected recording or room for ${mode}`)
        return {
          mode, extra, hint, latency: ctx.baseLatency, seconds: ctx.currentTime - start, moves, polls, quietest,
          underruns: before && after ? after.underrunEvents - before.underrunEvents : null,
          lostMs: before && after ? Math.round(1000 * (after.underrunDuration - before.underrunDuration)) : null,
        }
      } finally {
        clearInterval(timer)
        source?.stop()
        mixer?.close()
        await ctx.close()
      }
    }, { mode, fallback, extra })
    console.log(JSON.stringify(report))
    reports.push(report)
  }
  assert.deepEqual(errors, [])
  for (const r of reports) {
    assert.ok(Number.isFinite(r.quietest) && r.quietest > .00001 && r.seconds > 9, JSON.stringify(r))
    if (r.mode.startsWith('moving')) assert.ok(r.moves > 100)
  }
  if (process.argv.includes('--strict')) {
    for (const r of reports) assert.equal(r.underruns, 0, JSON.stringify(r))
  } else if (reports.some(r => r.underruns !== 0)) {
    console.warn('Output delivery has gaps or unavailable counters. See the measurements above.')
  }
} finally {
  await browser.close()
}
