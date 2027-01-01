// node tests/audio-rack-stress.mjs
// Use ALL=1 for every strip, VINTAGE=1 for a fitted circuit on each host,
// STEPS=1 for one control at a time. RATES=8000,48000,192000 and EFFECTS=Comb,EQ
// choose clocks and inserts. PAIRS=1 covers every min/max pair per insert,
// then repeats with power on and a nonzero mix. The default samples a
// channel, both returns and Master at 48 kHz. Keep this out of the fast suite. Each group of eight
// strips owns a real OfflineAudioContext with a separate pair per strip.
//
// No speaker, no destination gain and no monitor mute in this measurement.
// Render both ears BEFORE the final safety limiter. A hot but finite insert
// is different from a corrupt sample or a worklet that stopped mid-block.
import './background.mjs'
import assert from 'node:assert/strict'
import { writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { masterHeadroom } from './master-headroom.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: ['insert-design', 'insert', 'audio-design', 'effect-chains', 'vintage-design', 'vintage-effects',
      'limiter', 'equalizer']
      .map((name) => `export * from './packages/waterfall-core/src/sim/${name}'`)
      .concat('export { audioStimuli } from "./tests/audio-stimuli.mjs"')
      .join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  minify: true,
  target: 'es2022',
  format: 'iife',
  globalName: 'mixer',
})
const settings = {
  rates: (process.env.RATES ?? '48000').split(',').map(Number),
  all: process.env.ALL === '1',
  effects: (process.env.EFFECTS ?? '').split(',').filter(Boolean),
  vintage: process.env.VINTAGE === '1',
  frames: Number(process.env.FRAMES ?? 8192),
  steps: process.env.STEPS === '1',
  pairs: process.env.PAIRS === '1',
}
// Use whole quanta so an edit can't be rounded onto the preceding
// one by OfflineAudioContext.suspend. Leave a full impulse pair even
// in the shortest stimulus window.
assert.ok(Number.isSafeInteger(settings.frames) && settings.frames >= 2048 && settings.frames % 128 === 0)
assert.ok(settings.rates.every((r) => Number.isInteger(r) && r >= 8000 && r <= 192000))

assert.ok(!(settings.steps && settings.pairs), 'Choose STEPS or PAIRS per run')

async function render({ rate, all, effects, vintage, frames, steps, pairs }) {
  // Two distinct dial indices differ in at least one bit. That bit's row
  // and its inverse give low/high and high/low. Two uniform rows give the
  // other two combinations.
  function endpoints(count) {
    const rows = [Array(count).fill(0), Array(count).fill(1)]
    for (let bit = 1; bit < count; bit *= 2) {
      const row = Array.from({ length: count }, (_, i) => (i & bit ? 1 : 0))
      rows.push(row, row.map((x) => 1 - x))
    }
    return rows
  }
  function verifyPairs(rows, keys) {
    for (let i = 0; i < keys.length; i++) {
      for (let j = 0; j < i; j++) {
        let seen = 0
        for (const row of rows) seen |= 1 << (2 * row[i] + row[j])
        if (seen !== 15) throw Error(`Incomplete pair ${keys[j]}, ${keys[i]}`)
      }
    }
    return (keys.length * (keys.length - 1)) / 2
  }
  const {
    availableEffects,
    audioControls,
    audioDefaults,
    channelIds,
    createInsert,
    deviceControls,
    deviceKeys,
    insertControls,
    insertDefaults,
    insertOwners,
    starting,
    vintageUnits,
  } = window.mixer
  const tracks = all ? [...channelIds, 'Master'] : ['Falls', 'TapeA', 'TapeB', 'Master']
  const catalogue = { ...audioControls, ...insertControls }
  const base = { ...audioDefaults, ...insertDefaults }
  const failures = [],
    results = [],
    keysMoved = new Set(),
    errors = []
  let renders = 0,
    paths = 0,
    updates = 0,
    samples = 0,
    nodes = 0,
    endpointPairs = 0
  const Worklet = window.AudioWorkletNode
  window.AudioWorkletNode = class extends Worklet {
    constructor(ctx, id, options) {
      super(ctx, id, options)
      nodes++
      // A thrown worklet keeps sending *finite* silence, which would satisfy
      // the sample bound. Collect the error from the actual audio thread.
      this.addEventListener('processorerror', () => errors.push(id))
    }
  }
  const wave = window.mixer.audioStimuli(rate, frames)
  const order = availableEffects('Falls').filter((name) => !effects.length || effects.includes(name))
  if (!order.length || effects.some((id) => !order.includes(id))) throw Error('Unknown effect in ' + effects)
  for (const effect of order) {
    // Take the public template keys from a normal strip. Master has
    // unprefixed names for its original four processors and returns store
    // their record heads separately. Reading only audioFx* would miss both.
    const controls = [...insertOwners.values()].filter((o) => o.id === 'Falls' && o.device === effect).map((o) => o.key)
    const [power, blend] = deviceControls(effect)
    const standalone = effect === 'EQ+'
    if (!standalone && !controls.length) throw Error('No template dials for ' + effect)
    const dialCount = standalone ? 1 + Math.max(...vintageUnits.map(u => u.dials.length)) : controls.length
    let maximum = 0,
      loudest,
      quiet = 0,
      n = 0,
      peakInput = 0,
      after = 0
    // Pairs cover shared parameter addresses. Model-specific boards have
    // their own layout and continue through the board sweep.
    const pairRows = pairs && controls.length ? endpoints(controls.length) : null
    for (let first = 0; first < tracks.length; first += 8) {
      const group = tracks.slice(first, first + 8)
      const count = steps ? 4 + 2 * dialCount : 8
      const length = count * frames
      await renderGroup(first, group, pairRows ? (3 + 2 * pairRows.length) * frames : length)
    }
    async function renderGroup(first, group, length) {
      const count = length / frames
      const ctx = new OfflineAudioContext(group.length * 2, length, rate)
      const source = ctx.createBufferSource()
      source.buffer = ctx.createBuffer(2, length, rate)
      for (let ear = 0; ear < 2; ear++) {
        const x = source.buffer.getChannelData(ear)
        for (let window = 0; window < count - 1; window++) x.set(wave[ear], window * frames)
      }
      const collector = ctx.createChannelMerger(group.length * 2)
      collector.connect(ctx.destination)
      // The split keeps opposite ears separate. Summing them is a false
      // pass for a runaway signal with opposite polarity in the other ear.
      const chains = group.map((track, index) => {
        const out = ctx.createChannelSplitter(2)
        out.connect(collector, 0, 2 * index)
        out.connect(collector, 1, 2 * index + 1)
        const rack = createInsert(track, source, out)
        const bank = deviceKeys(track),
          head = effect === 'Tape' && (track === 'TapeA' || track === 'TapeB')
        const key = (k) =>
          head ? 'audio' + track + (k === 'audioTapeBypass' ? 'HeadBypass' : k.slice('audioTape'.length)) : bank[k]
        const bypass = power && key(power),
          wet = blend && !head ? key(blend) : undefined
        const own = controls.filter((k) => !(head && k === blend)).map(key)
        for (const addr of own) if (!catalogue[addr]) throw Error([track, effect, 'unknown dial', addr].join(' '))
        if (!standalone && (!bypass || !catalogue[bypass])) throw Error('bad bypass ' + effect)
        const unit = vintageUnits[(first + index + order.indexOf(effect)) % vintageUnits.length]
        const board = {
          id: unit.id,
          on: true,
          values: { ...starting(unit), ...unit.example, color: 5, drive: 12, spread: 100 },
        }
        const state = Object.assign(Object.create(base), {
          effectChains: { [track]: [effect] },
          vintageFX: vintage ? { [track]: { [effect]: board } } : null,
        })
        const applied = []
        let previous
        function setPair(turn) {
          const moving = turn > 0 && turn < count - 2
          const row = moving && pairRows[(turn - 1) % pairRows.length]
          for (const [i, k] of own.entries()) {
            state[k] = moving ? catalogue[k][1 + row[i]] : base[k]
            if (moving) keysMoved.add(k)
          }
          if (turn === 0 || turn > pairRows.length) {
            state[bypass] = 0
            if (wet) state[wet] = 65
          } else {
            // Count the actual settings, including return head aliases,
            // only during the unmodified pass through the endpoints.
            applied.push(own.map((k) => Number(state[k] === catalogue[k][2])))
            if (turn === pairRows.length) endpointPairs += verifyPairs(applied, own)
          }
        }
        function setDials(turn) {
          // All-max often also means bypass. Include that exact frame, then
          // repeat with power forced on so it cannot hide a broken processor.
          if (standalone) {
            // The circuit lives in an immutable row, with individual ranges
            // and switches for each model. Change a fresh row on every tick.
            const values = { ...board.values }
            const endpoint = Math.floor((turn - 1) / 2)
            const on = steps ? endpoint !== unit.dials.length || turn % 2 === 0 : turn !== 2
            if (!on) keysMoved.add(track + '/' + unit.id + '/on')
            for (const [i, d] of unit.dials.entries()) {
              if (steps ? i !== endpoint : turn === 0 || turn === 6) continue
              const high = steps ? turn % 2 === 0 : turn !== 1 && (turn < 4 || (i + turn) % 2 === 0)
              values[d.key] = high ? d.max : d.min
              keysMoved.add(track + '/' + unit.id + '/' + d.key)
            }
            state.vintageFX = { [track]: { [effect]: { id: unit.id, on, values } } }
          } else if (steps) {
            // Restore the last field before the next one. For a power
            // or wet control the endpoint itself wins over the test's
            // usual active, part-wet setup. Otherwise a sweep could
            // claim it reached bypass without ever bypassing anything.
            if (previous) state[previous] = base[previous]
            state[bypass] = 0
            if (wet) state[wet] = 65
            const k = turn > 0 ? own[Math.floor((turn - 1) / 2)] : undefined
            if (k) {
              state[k] = catalogue[k][turn % 2 === 1 ? 1 : 2]
              keysMoved.add(k)
            }
            previous = k
          } else {
            for (const [i, k] of own.entries()) {
              const [, min, max] = catalogue[k]
              state[k] =
                turn === 0 || turn === 6
                  ? base[k]
                  : turn === 1
                    ? min
                    : turn < 4
                      ? max
                      : (i + turn) % 2 === 0
                        ? max
                        : min
              if (turn > 0) keysMoved.add(k)
            }
          }
          if (!standalone && !steps && turn !== 2) {
            state[bypass] = 0
            if (wet && (turn === 0 || turn === 4 || turn === 5 || turn === 6)) state[wet] = 65
            state.audioTempo = turn % 2 === 0 ? 200 : 40
          }
        }
        function update(turn) {
          if (pairRows) setPair(turn)
          else setDials(turn)
          if (track === 'Master') rack.updateMaster(state, [effect])
          else rack.update(state)
          updates++
        }
        return { track, rack, update }
      })
      const set = async (step) => {
        for (const chain of chains) chain.update(step)
        await Promise.all(chains.map((c) => c.rack.ready))
      }
      await set(0)
      source.start()
      const suspended = []
      for (let turn = 1; turn < count - 1; turn++) {
        suspended.push(
          ctx.suspend((turn * frames) / rate).then(async () => {
            try {
              await set(turn)
            } finally {
              await ctx.resume()
            }
          }),
        )
      }
      const [pcm] = await Promise.all([ctx.startRendering(), ...suspended])
      for (const [index, { track, rack }] of chains.entries()) {
        let audible = false
        for (let ear = 0; ear < 2; ear++) {
          const data = pcm.getChannelData(2 * index + ear)
          for (let i = 0; i < data.length; i++) {
            const x = Math.abs(data[i])
            if (!Number.isFinite(x)) {
              failures.push({ track, effect, ear, i, reason: 'nonfinite sample' })
              break
            }
            if (x > maximum) {
              maximum = x
              loudest = { track, ear, i, turn: Math.floor(i / frames) }
            }
            if (i < frames) peakInput = Math.max(peakInput, x)
            if (i >= length - frames) after = Math.max(after, x)
            if (x > 1e-7) audible = true
          }
        }
        if (!audible) {
          quiet++
          failures.push({ track, effect, reason: 'always silent' })
        }
        rack.close()
        n++
      }
      source.disconnect()
      collector.disconnect()
      samples += length * group.length * 2
      renders++
      paths += group.length
    }
    const row = { rate, effect, n, maximum, loudest, quiet, after, peakInput }
    console.log(JSON.stringify(row))
    results.push(row)
  }
  return { rate, paths, updates, renders, samples, nodes, endpointPairs, keys: keysMoved.size, errors, failures, results }
}
await mkdir('.cache', { recursive: true })
// Separate attempts may render different rate sets at the same time.
const directory = await mkdtemp('.cache/offline-rack-')
const fixture = resolve(directory, 'stress.html')
const faults = []
let browser
try {
  await writeFile(fixture, '<!doctype html><title>Offline rack</title>')
  browser = await launchChrome({ channel: 'chrome', args: ['--disable-gpu', '--mute-audio'] })
  for (const rate of settings.rates) {
    const page = await browser.newPage()
    page.on('pageerror', (error) => faults.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') faults.push(msg.text())
      else if (msg.text().startsWith('{')) console.log(msg.text())
    })
    await page.goto(pathToFileURL(fixture).href)
    await page.addScriptTag({ content: outputFiles[0].text })
    // The main sweep measures inserts before the limiter. Follow a hot
    // signal through the actual shared bus as a separate measurement.
    if (!settings.effects.length || settings.effects.includes('EQ')) {
      const master = await page.evaluate(masterHeadroom, rate)
      console.log('MASTER', JSON.stringify({ rate, master }))
    }
    const report = await page.evaluate(render, { rate, ...settings })
    const { results, ...summary } = report
    assert.ok(results.length && summary.keys && summary.updates && summary.samples)
    console.log('RACK', JSON.stringify(summary))
    await page.close()
    if (report.errors.length || report.failures.length) faults.push(summary)
  }
} finally {
  try {
    await browser?.close()
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
assert.deepEqual(faults, [])
