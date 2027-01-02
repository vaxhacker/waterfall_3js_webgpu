// node tests/insert-response.mjs
// Reach the other rack controls through a live strip. Unlike hot edits,
// three identical short performances let us distinguish a dial response
// from ordinary differences between two instances of a processor.
import { cpuBudget } from './background.mjs'
import { browserLanes } from './cores.mjs'
import { inGroups } from './side-by-side.mjs'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { eqPlusOrder } from './eq-plus.mjs'
import { launchChrome } from './launch-chrome.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { legacyConverterKey } from './src/sim/converter-design'
      export { audioNodes } from './src/sim/audio-nodes'
      export { analogStage } from './src/sim/analog'
      export { vintagePlan } from './src/sim/vintage-filter'
      export { vintageUnits, starting } from './src/sim/vintage-design'
      export { makeVintage } from './src/sim/vintage-kernel'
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

async function render({ effect, batches }) {
  const { defaults, areaResponse, audioControls, audioAdvice, deviceKeys, insertAdvice, insertControls,
    createInsert, deviceControls, audioStimuli, legacyConverterKey } = window.rack
  const keys = deviceKeys('Falls')
  const [power, blend] = deviceControls(effect)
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
        if (key === 'audioEqOversample') p.audioEqEngine = 1
        for (const lane of ['', 'Side']) for (const band of 'ABCDEFGH') {
          const stem = `audioEq${lane}${band}`
          p[`${stem}Type`] = 0
          p[`${stem}On`] = 1
          p[`${stem}Gain`] = lane ? -5 : 6
          // The dials of a movement need one, at a level that this sound reaches.
          if (key.startsWith(stem) && /(Range|Threshold|Attack|Release|Spectral|Firm)$/.test(key)) {
            p[`${stem}Range`] = -12
            p[`${stem}Threshold`] = -50
          }
        }
        break
      case 'Tape':
        if (key.startsWith('audioTapeShell')) {
          Object.assign(p, {
            audioTapeMachine: 8, audioTapeRecord: 6, audioTapeAzimuth: 5, audioTapeShellEncode: 1,
            audioTapeShellModNoise: 35, audioTapeShellMains: 1, audioTapeShellHum: -52,
            audioTapeShellDrop: 120, audioTapeShellLength: 65, audioTapeShellScrape: 50,
          })
          // Leave time for the adjacent wrap to reach the playback head.
          if (key.includes('Print')) Object.assign(p, {
            audioTapeShellPack: 0, audioTapeShellSpeed: 2, audioTapeShellPrint: -24,
          })
          break
        }
        p.audioTapeStock = 1
        if (key === 'audioTapeMakeup') p.audioTapeRecord = 9
        if (/Reference|Flux/.test(key)) p.audioTapeProfile = 2
        if (/Gap|Thickness|Spacing|Width|Azimuth/.test(key)) {
          p.audioTapeProfile = 1
          p.audioTapeAzimuth = 12
        }
        if (key === 'audioTapeNoise') p.audioTapeHiss = 55
        if (key === 'audioTapeDecode') p.audioTapeEncode = 1
        if (/Pressure|Range|Invert/.test(key)) p.audioTapeFlange = 1
        if (/Sweep|Throw/.test(key)) p.audioTapeFlange = 2
        if (key === 'audioTapeDigital') p.audioTapeMachine = 6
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
        if (key === 'audioConverterReplay') {
          // Auto on the original sampler already selects cubic. On the
          // S950 it selects linear, and only transposed audio resamples.
          p.audioConverterMachine = 1
          p.audioConverterPitch = 7
        }
        break
      case 'Gate':
        p.audioGateThreshold = -8
        p.audioGateHold = 10
        // These two shape the expander. The hard gate has no use for them.
        if (/Ratio|Knee/.test(key)) p.audioGateExpand = 1
        break
      case 'Reverb':
        p.audioArea = 45
        if (key.startsWith('audioIR')) {
          p.audioIRMode = key === 'audioIRHold' ? 2 : 1
          p.audioIRTarget = 5
          p.audioIRMorph = 80
        }
        p.audioWander = 6
        if (key.includes('Tank')) {
          p.audioTankModel = 1
          p.audioTankValve = 1
        }
        break
      case 'AUDIOWARMER':
        p.audioWarmBands = 1
        if (/HP|Bleed|Noise/.test(key)) p.audioWarmMachine = 1
        if (/Grid|Cathode|Sag/.test(key)) p.audioWarmValve = 1
        if (/Stock|Bias|Flux/.test(key)) {
          p.audioWarmModel = 1
          p.audioWarmStock = 1
        }
        break
      case 'TURBULENCE':
        p.audioFlightBank = key.startsWith('audioFlightTrail') ? 0 : 1
        if (!p.audioFlightBank) {
          p.audioFlightTrails = 1
          p.audioFlightEcho = 70
        }
        p.audioFlightPattern = key.includes('Step') ? 65535 : 46811
        if (/Grid|Cathode|Sag/.test(key)) p.audioFlightValve = 1
        break
      case 'ROT0R':
        p.audioRotorHold = 0
        p.audioRotorSpeed = key.endsWith('Fast') ? 2 : 1
        break
      case 'SPACEDUB':
        if (key.startsWith('audioEcho')) {
          p.audioDubModel = 2
          p.audioEchoClock = 0
          p.audioEchoTime = 45
          if (/Inch|Time[23]|Distance/.test(key)) p.audioEchoMode = 10 // all three heads
          if (key === 'audioEchoPitch') p.audioEchoMachine = 4
          if (key.includes('Inch')) p.audioEchoDistance = 1
          if (/Time[23]/.test(key)) p.audioEchoDistance = 2
          p.audioEchoCoils = 1
          p.audioEchoStock = 1
          if (/Valve(Bias|Sag)/.test(key)) p.audioEchoRecordValve = 1
        }
        break
      case 'MISTBANK':
        // L/R and Mid/Side balance coincide at the centre setting.
        if (key === 'audioMistMode') p.audioMistEarlyBalance = 50
        // Focus takes the first reflections out of Buildup, so it needs some.
        if (key === 'audioMistFocus') p.audioMistBuildup = 120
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
  const normalFrames = ({
    TURBULENCE: 69120, Trails: 32768, Dotted: 32768, BLKH0LE: 32768, MISTBANK: 32768,
    // The first drift target arrives after 710 ms.
    SPACEDUB: 65536, Reverb: 65536, Tape: 16384, Gate: 24576, Glue: 24576,
  })[effect] ?? 8192
  const normalWave = audioStimuli(48000, normalFrames)
  const readings = [], faults = []
  const Worklet = window.AudioWorkletNode
  const captures = new WeakMap()
  window.AudioWorkletNode = class extends Worklet {
    constructor(context, id, options) {
      super(context, id, options)
      if (id === 'cascade-ir-lab' && options?.processorOptions?.live)
        this.port.addEventListener('message', () => captures.set(context, (captures.get(context) ?? 0) + 1))
      this.addEventListener('processorerror', event => faults.push(id + ': ' + event.message))
    }
  }
  for (const batch of batches) {
    const rate = batch.includes('audioMistMatch') ? 96000 : 48000
    const frames = (batch.some(key => /TapeShell(Print|Depth|Length|Drop|Edge)/.test(key)) ? 65536 : normalFrames) * rate / 48000
    const wave = frames === normalFrames ? normalWave : audioStimuli(rate, frames)
    const ctx = new OfflineAudioContext(batch.length * 6, frames, rate)
    const source = ctx.createBufferSource()
    source.buffer = ctx.createBuffer(2, frames, rate)
    for (let ear = 0; ear < 2; ear++) source.buffer.copyToChannel(wave[ear], ear)
    const join = ctx.createChannelMerger(batch.length * 6)
    join.connect(ctx.destination)
    const racks = [], triggers = []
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
        const settings = Object.assign(Object.create(setup), { [addr]: value })
        const update = s => rack.update(s, undefined, true, false, area)
        if (key === 'audioTapeThrow' || key === 'audioTapeSweep') {
          // The throw is an edge. Loading a scene must never trigger it.
          const edge = keys.audioTapeThrow
          update(Object.assign(Object.create(settings), { [edge]: 0 }))
          triggers.push(() => update(Object.assign(Object.create(settings), {
            [edge]: key === 'audioTapeThrow' ? value : 1,
          })))
        } else if (key === 'audioRotorRamp') {
          update(settings)
          triggers.push(() => update(Object.assign(Object.create(settings), { [keys.audioRotorSpeed]: 2 })))
        } else if (key === 'audioIRFreeze') {
          update(Object.assign(Object.create(settings), { [addr]: 0 }))
          triggers.push(() => update(settings))
        } else update(settings)
        racks.push(rack)
      }
      return { key, label, intent, patch, min, max }
    })
    await Promise.all(racks.map(x => x.ready))
    source.start()
    const stop = triggers.length ? ctx.suspend(.04) : undefined
    // Give the main thread both full half-second IR captures at the same
    // suspended audio times. Hold must keep the first capture.
    const live = batch.includes('audioIRHold') ? [.51, 1.01].map(t => ctx.suspend(t)) : []
    const render = ctx.startRendering()
    if (stop) {
      await stop
      for (const trigger of triggers) trigger()
      await ctx.resume()
    }
    for (const [index, pending] of live.entries()) {
      await pending
      // Three first captures. Only the two unlatched instances refresh.
      const expected = index ? 5 : 3
      for (let i = 0; i < 200 && (captures.get(ctx) ?? 0) < expected; i++) await new Promise(resolve => setTimeout(resolve, 5))
      if (captures.get(ctx) !== expected) throw Error(`IR Hold got ${captures.get(ctx)} captures, expected ${expected}`)
      await ctx.resume()
    }
    const pcm = await render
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
      // Group links later edits. The four old filter addresses are kept
      // for loaded scenes. Neither is allowed to change a single sample.
      if (legacyConverterKey(dial.key) || dial.key === 'audioTapeGroup') {
        if (spread || change || !low) faults.push(dial.key + ' must null on a live signal')
      } else if (change <= Math.max(1e-7, 2 * spread)) faults.push(dial.key)
      else if (louder.test(dial.key) && high <= low) faults.push(`${dial.key} failed to raise RMS`)
      else if (dial.key === 'audioGateThreshold' && high >= low) faults.push('Gate failed to close')
    }
    for (const rack of racks) rack.close()
    source.disconnect()
    join.disconnect()
  }
  window.AudioWorkletNode = Worklet
  return { frames: normalFrames, faults, readings }
}

function dialBatches(dials) {
  // Each graph gets its own stereo pair. 5 controls × 3 instances × 2
  // ears stays below Web Audio's limit of 32 destination channels.
  // Keep the pair of live IR updates independent of the room selector,
  // which can also start a capture when pointed at its last position.
  // The 48 kHz match only acts above 48 kHz, so it gets a faster context.
  const alone = ['audioIRHold', 'audioMistMatch'].filter(key => dials.includes(key))
  const regular = dials.filter(key => !alone.includes(key))
  return [...inGroups(regular, 5), ...alone.map(key => [key])]
}

await mkdir('.cache', { recursive: true })
await writeFile('.cache/insert-response.html', '<!doctype html><title>Rack measurements</title>')
const browser = await launchChrome({ channel: 'chrome', args: ['--mute-audio', '--disable-gpu'] })
const errors = []
async function visit(check) {
  const context = await browser.newContext()
  try {
    const page = await context.newPage()
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    await page.goto(pathToFileURL(resolve('.cache/insert-response.html')).href)
    await page.addScriptTag({ content: outputFiles[0].text })
    return await check(page)
  } finally {
    await context.close()
  }
}

try {
  const inventory = await visit(page => page.evaluate(() => {
    const owners = [...window.rack.insertOwners.values()].filter(v => v.id === 'Falls')
    return Object.fromEntries(window.rack.availableEffects('Falls').map(name =>
      [name, owners.filter(v => v.device === name).map(v => v.key)]))
  }))
  const names = Object.keys(inventory)
  const probes = process.env.EFFECTS?.split(',') ?? names.filter(id => !['UNDERTOW', 'RIPTIDE', 'FUMAR0LE'].includes(id))
  assert.ok(probes.length && probes.every(name => names.includes(name)))
  // A renderer can run out of WebAssembly address space before Chrome
  // collects earlier offline contexts. Two batches of 15 racks need at
  // most 60 memories. Keep each min/min/max comparison on the same clock.
  const perPage = 2
  const queue = []
  const plans = []
  for (const effect of probes) {
    if (effect === 'EQ+') {
      queue.push(() => visit(async page => {
        await page.evaluate(() => { window.eq = window.rack })
        const order = await page.evaluate(eqPlusOrder)
        assert.equal(order.paths, 24)
        console.log(JSON.stringify({ effect, ...order }))
      }))
      continue
    }
    const batches = dialBatches(inventory[effect])
    const parts = []
    for (const [i, group] of inGroups(batches, perPage).entries()) {
      queue.push(async () => {
        parts[i] = await visit(page => page.evaluate(render, { effect, batches: group }))
      })
    }
    plans.push({ effect, batches, parts })
  }
  const lanes = Math.min(4, browserLanes(undefined, cpuBudget), queue.length)
  const workers = await Promise.allSettled(Array.from({ length: lanes }, async () => {
    while (queue.length) await queue.shift()()
  }))
  for (const worker of workers) if (worker.status === 'rejected') throw worker.reason
  for (const { effect, batches, parts } of plans) {
    const readings = parts.flatMap(part => part.readings)
    assert.ok(readings.length, effect)
    assert.deepEqual(readings.map(dial => dial.key), batches.flat(), effect)
    assert.deepEqual(batches.flat().sort(), inventory[effect].sort(), effect)
    const summary = { effect, frames: parts[0].frames, count: readings.length, faults: parts.flatMap(part => part.faults) }
    await writeFile(`.cache/insert-response-${effect}.json`, JSON.stringify({ ...summary, readings }, null, 2))
    console.log(JSON.stringify(summary))
    errors.push(...summary.faults)
  }
} finally {
  await browser.close()
}
assert.deepEqual(errors, [])
