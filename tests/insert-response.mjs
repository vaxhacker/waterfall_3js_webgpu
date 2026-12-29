// node tests/insert-response.mjs
// Reach the other rack controls through a live strip. Unlike hot edits,
// three identical short performances let us distinguish a dial response
// from ordinary differences between two instances of a processor.
import './background.mjs'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { defaults } from './src/sim/settings'
      export { areaResponse } from './src/sim/environmental-acoustics'
      export { audioControls, audioAdvice } from './src/sim/audio-design'
      export { deviceKeys, insertOwners, insertAdvice, insertControls } from './src/sim/insert-design'
      export { availableEffects } from './src/sim/effect-chains'
      export { createInsert } from './src/sim/insert'
      export { deviceControls } from './src/sim/vintage-effects'
      export { audioStimuli } from './tests/audio-stimuli.mjs'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, minify: true, target: 'es2022', format: 'iife', globalName: 'rack',
})

async function render(effect) {
  const { defaults, areaResponse, audioControls, audioAdvice, deviceKeys, insertOwners, insertAdvice, insertControls,
    createInsert, deviceControls, audioStimuli } = window.rack
  const keys = deviceKeys('Falls')
  const [power, blend] = deviceControls(effect)
  const dials = [...insertOwners.values()].filter(v => v.id === 'Falls' && v.device === effect).map(v => v.key)
  // The fallback landscape has open sky. Use a reflective ceiling to
  // measure Top along with the other five faces of the room.
  const area = effect === 'Reverb' ? areaResponse({ ...defaults, region: 'Cavern' }) : undefined
  // Exercise conditional stages. A flat EQ or an empty socket is meant
  // to null even when its frequency or cathode control moves.
  function fixture(key) {
    const p = { [power]: 0 }
    if (blend) p[blend] = 80
    switch (effect) {
      case 'EQ':
        p.audioEqMode = 1
        for (const lane of ['', 'Side']) for (const band of 'ABCDEFGH') {
          const stem = `audioEq${lane}${band}`
          p[`${stem}Type`] = 0
          p[`${stem}On`] = 1
          p[`${stem}Gain`] = lane ? -5 : 6
        }
        break
      case 'Tape':
        p.audioTapeStock = 1
        if (key.includes('Valve')) p.audioTapeRecordValve = 1
        break
      case 'Glue':
        p.audioGlueThreshold = -18
        p.audioGlueRange = 14
        // The Console model charges its fast capacitor on short bursts.
        p.audioGlueModel = key === 'audioGlueAuto' ? 3 : 1
        break
      case 'Converter':
        if (/Wide|Capture|Restore|Deviation/.test(key)) p.audioConverterBank = 1
        if (/Sockets|Grid|Cathode|Sag/.test(key)) p.audioConverterValve = 1
        p.audioConverterFilter = 1
        break
      case 'Gate':
        p.audioGateThreshold = -8
        p.audioGateHold = 10
        break
      case 'Reverb':
        p.audioArea = 45
        p.audioWander = 6
        if (key.includes('Tank')) {
          p.audioTankModel = 1
          p.audioTankValve = 1
        }
        break
      case 'AUDIOWARMER':
        p.audioWarmBands = 1
        if (/Grid|Cathode|Sag/.test(key)) p.audioWarmValve = 1
        if (/Stock|Bias|Flux/.test(key)) {
          p.audioWarmModel = 1
          p.audioWarmStock = 1
        }
        break
      case 'TURBULENCE':
        p.audioFlightBank = 1
        p.audioFlightPattern = key.includes('Step') ? 65535 : 46811
        if (/Grid|Cathode|Sag/.test(key)) p.audioFlightValve = 1
        break
      case 'SPACEDUB':
        if (key.startsWith('audioEcho')) {
          p.audioDubModel = 2
          p.audioEchoClock = 0
          p.audioEchoTime = 45
          p.audioEchoCoils = 1
          p.audioEchoStock = 1
          if (/Valve(Bias|Sag)/.test(key)) p.audioEchoRecordValve = 1
        }
        break
      case 'MISTBANK':
        // L/R and Mid/Side balance coincide at the centre setting.
        if (key === 'audioMistMode') p.audioMistEarlyBalance = 50
        p.audioMistEarlyGain = 5
        p.audioMistLateGain = -5
        p.audioMistLateShape = 1
        if (key.includes('Feel')) p.audioMistClock = 6
        if (/Grid|Cathode|Sag/.test(key)) p.audioMistValve = 1
        break
      case 'Trails':
        p.audioTrailTime = 70
        break
    }
    delete p[key]
    return p
  }
  const rate = 48000
  const frames = ({
    TURBULENCE: 69120, Trails: 32768, Dotted: 32768, BLKH0LE: 32768, MISTBANK: 32768,
    // The first drift target arrives after 710 ms.
    SPACEDUB: 65536, Reverb: 32768, Tape: 16384, Gate: 24576, Glue: 24576,
  })[effect] ?? 8192
  const wave = audioStimuli(rate, frames)
  const readings = [], faults = []
  const Worklet = window.AudioWorkletNode
  window.AudioWorkletNode = class extends Worklet {
    constructor(context, id, options) {
      super(context, id, options)
      this.addEventListener('processorerror', () => faults.push(id))
    }
  }
  // Each graph gets its own stereo pair. 5 controls × 3 instances × 2
  // ears stays below Web Audio's limit of 32 destination channels.
  for (let start = 0; start < dials.length; start += 5) {
    const batch = dials.slice(start, start + 5)
    const ctx = new OfflineAudioContext(batch.length * 6, frames, rate)
    const source = ctx.createBufferSource()
    source.buffer = ctx.createBuffer(2, frames, rate)
    for (let ear = 0; ear < 2; ear++) source.buffer.copyToChannel(wave[ear], ear)
    const join = ctx.createChannelMerger(batch.length * 6)
    join.connect(ctx.destination)
    const racks = []
    const cases = batch.map(key => {
      const addr = keys[key]
      const [label, min, max] = insertControls[addr] ?? audioControls[addr]
      const intent = insertAdvice[addr] ?? audioAdvice[addr]
      const patch = fixture(key)
      const setup = Object.create(defaults)
      setup.audioTempo = 200
      setup.effectChains = { Falls: [effect] }
      for (const [k, v] of Object.entries(patch)) {
        if (!keys[k]) throw Error(`Unknown setup dial ${k}`)
        const [, lo, hi] = insertControls[keys[k]] ?? audioControls[keys[k]]
        if (v < lo || v > hi) throw Error(`Out of range fixture ${k} = ${v}`)
        setup[keys[k]] = v
      }
      for (const value of [min, min, max]) {
        const out = ctx.createChannelSplitter(2)
        out.connect(join, 0, 2 * racks.length)
        out.connect(join, 1, 2 * racks.length + 1)
        const rack = createInsert('Falls', source, out)
        rack.update(Object.assign(Object.create(setup), { [addr]: value }), undefined, true, false, area)
        racks.push(rack)
      }
      return { key, label, intent, patch, min, max }
    })
    await Promise.all(racks.map(x => x.ready))
    source.start()
    const pcm = await ctx.startRendering()
    for (const [i, dial] of cases.entries()) {
      let spread = 0, change = 0, low = 0, high = 0
      for (let side = 0; side < 2; side++) {
        const a = pcm.getChannelData(i * 6 + side)
        const b = pcm.getChannelData(i * 6 + side + 2)
        const c = pcm.getChannelData(i * 6 + side + 4)
        for (let j = 0; j < frames; j++) {
          spread = Math.max(spread, Math.abs(a[j] - b[j]))
          change = Math.max(change, Math.abs(a[j] - c[j]))
          low += a[j] * a[j]
          high += c[j] * c[j]
        }
      }
      low = Math.sqrt(low / (2 * frames))
      high = Math.sqrt(high / (2 * frames))
      if (!Number.isFinite(low + high + spread + change)) throw Error(`Nonfinite signal ${dial.key}`)
      if (!dial.intent) throw Error(`No intent ${dial.key}`)
      readings.push({ ...dial, spread, change, low, high })
      const louder = /^audio(Eq(Side)?[A-H]Gain|EqTrim|EqWidth|TapeTrim|PeakCeiling|GlueMakeup|ConverterTrim|MistOutput|WarmOutput|GateFloor)$/
      if (change <= Math.max(1e-7, 2 * spread)) faults.push(dial.key)
      else if (louder.test(dial.key) && high <= low) faults.push(`${dial.key} failed to raise RMS`)
      else if (dial.key === 'audioGateThreshold' && high >= low) faults.push('Gate failed to close')
    }
    for (const rack of racks) rack.close()
    source.disconnect()
    join.disconnect()
  }
  window.AudioWorkletNode = Worklet
  return { effect, frames, count: readings.length, faults, readings }
}

await mkdir('.cache', { recursive: true })
await writeFile('.cache/insert-response.html', '<!doctype html><title>Rack measurements</title>')
const browser = await launchChrome({ channel: 'chrome', args: ['--mute-audio', '--disable-gpu'] })
const errors = []
try {
  const page = await browser.newPage()
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  await page.goto(pathToFileURL(resolve('.cache/insert-response.html')).href)
  await page.addScriptTag({ content: outputFiles[0].text })
  const names = await page.evaluate(() => window.rack.availableEffects('Falls'))
  const probes = process.env.EFFECTS?.split(',') ?? names.filter(id => !['UNDERTOW', 'RIPTIDE', 'FUMAR0LE'].includes(id))
  assert.ok(probes.length && probes.every(name => names.includes(name)))
  for (const name of probes) {
    const result = await page.evaluate(render, name)
    await writeFile(`.cache/insert-response-${name}.json`, JSON.stringify(result, null, 2))
    const { readings, ...summary } = result
    console.log(JSON.stringify(summary))
    assert.ok(readings.length)
    errors.push(...result.faults)
  }
} finally {
  await browser.close()
}
assert.deepEqual(errors, [])
