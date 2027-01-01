// Works out what every WaterfallMusic device needs and gives. Chain devices and
// generators are run with and without notes and sound. Constellation and the
// Studio windows need Web Audio, so theirs come from the flags the host reads.
// Run this file to print the table for device-facts.ts after a device changed.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
export async function bundle(contents) {
  const { metafile, outputFiles } = await build({
    stdin: { contents, resolveDir: resolve('examples/mixer'), loader: 'ts' },
    alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
    loader: { '.css': 'text', '.svg': 'text', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'text' },
    bundle: true, write: false, metafile: true, platform: 'node', format: 'esm',
  })
  const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
  return { api, inputs: Object.keys(metafile.inputs) }
}

const order = [
  'needsNotes', 'playsItself', 'movesControls', 'processesAudio', 'hearsSound', 'makesNotes', 'sendsNotes', 'replacesNotes', 'makesSound', 'sendsCC',
]
const list = found => order.filter(fact => found[fact])

const length = 16
const tempo = 120
const tune = [36, 41, 48, 53, 60, 64, 67, 72]
// Two tunes with other keys, times, lengths and velocities. None is on a step,
// so a pattern cannot look like the notes that went in.
const tunes = [
  tune.map((note, i) => ({ at: i * 2 + 0.37, length: 1.5, note, velocity: 100 })),
  tune.map((note, i) => ({ at: 14.13 - i * 2, length: 0.5, note: note + 1, velocity: 60 })).reverse(),
]
export const peak = sides => sides.reduce((most, side) => side.reduce((high, x) => Math.max(high, Math.abs(x)), most), 0)
const heard = sides => peak(sides) > 1e-4
const differs = (a, b) => a.some((side, k) => side.some((x, i) => Math.abs(x - b[k][i]) > 1e-4))
const has = ({ notes }, hit) => notes.some(n => n.note === hit.note && Math.abs(n.at - hit.at) < 1e-6)

export function measureChain({ processDevice, recording }, rate = 16000) {
  const size = Math.ceil((rate * length * 15) / tempo)
  const sources = Array.from({ length: 16 }, (_, i) => recording(i + 1))
  const quiet = () => [new Float32Array(size), new Float32Array(size)]
  const loud = () => [440, 660].map(hz => Float32Array.from({ length: size }, (_, i) => 0.3 * Math.sin((i * hz * 2 * Math.PI) / rate)))
  return (device, patch) => {
    const play = notes => processDevice(device, patch, { notes, length, tempo, channel: 1, controls: [], bars: 1 })
    const sound = (score, [left, right]) => {
      device.render(patch, { ...score, scheduled: true, loop: false, rate, root: 440, sources, left, right })
      return [left, right]
    }
    const idle = play([])
    const played = tunes.map(play)
    const found = { sendsCC: [idle, ...played].some(score => score.controls.length) }
    if (device.process || !device.render) {
      found.makesNotes = idle.notes.length > 0
      // Where a new note lands on a held one, the held one may be cut short.
      const kept = tunes.some((notes, i) => notes.filter(hit => has(played[i], hit)).length > notes.length / 2)
      found.sendsNotes = found.makesNotes ? kept : played.some(score => score.notes.length)
      found.replacesNotes = found.makesNotes && !kept
      found.needsNotes = !found.makesNotes && found.sendsNotes
    }
    if (!device.render) return list(found)
    const alone = heard(sound(idle, quiet()))
    if (device.kind === 'effect') {
      const input = loud()
      const without = sound(idle, loud())
      const works = heard(without) && differs(without, input)
      const answers = () => played.some(score => differs(sound(score, loud()), without))
      found.playsItself = alone
      found.needsNotes = !works && answers()
      found.processesAudio = works || found.needsNotes
    } else {
      found.playsItself = alone
      found.needsNotes = !alone && played.some(score => heard(sound(score, quiet())))
      found.makesSound = alone || found.needsNotes
    }
    return list(found)
  }
}

/** A generator plays in place of the steps of its track, except with a
 * `stepSource`. generatorPreview() in generators/bank.ts then hands it the steps. */
function measureGenerator(generator, patch) {
  const steps = tunes.map(notes => notes.map(hit => ({ ...hit })))
  const key = hits => JSON.stringify(hits.map(({ at, note }) => [at, note]))
  const idle = generator.generate(patch, length)
  const reads = !!patch.stepSource && steps.some(input => key(generator.generate(patch, length, input)) !== key(idle))
  return list({ makesNotes: idle.length > 0, sendsNotes: reads, replacesNotes: !reads })
}

/** The same flags as constellation/host.ts: with a channel, a device marked
 * `midi` plays that channel's notes only. Any other follows its own pattern. */
function rackFacts({ kind, midi, sense, capture, modulate }, patch) {
  const instrument = kind === 'instrument'
  return list({
    needsNotes: midi,
    playsItself: instrument && !midi,
    makesSound: instrument,
    movesControls: !!modulate,
    processesAudio: kind === 'effect',
    hearsSound: kind !== 'effect' && (sense || capture?.(patch)),
  })
}

/** Every key with the facts of the device, and of each factory preset that differs. */
export async function measureDevices(rate) {
  // Which Studio windows Music offers is decided in the workstation, which needs a page.
  const workstation = readFileSync('examples/mixer/waterfallmusic/workstation.ts', 'utf8')
  const rule = workstation.match(/^const sceneOnly[\s\S]*?^export const musicInstruments[\s\S]*?^\)$/m)?.[0]
  if (!rule) throw Error('The list of Studio windows moved out of workstation.ts')
  const { api } = await bundle(`
    import { studioModulators } from '@waterfallmusic/sdk/studio-routes'
    import { studioModes } from '@waterfallmusic/sdk/gates'
    import { instrumentIds, instruments, type InstrumentId } from '@waterfallsim/studio/ui/instrument-catalog'
    import { mixerBuses } from '@waterfallsim/studio/scene/mixer'
    export { deviceBank, defaultsFor, patchFor, processDevice } from '@waterfallmusic/sdk/devices/bank'
    export { recording } from '@waterfallmusic/sdk/devices/tape'
    export { devices, defaultsFor as rackDefaults } from '@waterfallmusic/sdk/constellation/bank'
    export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
    export { midiDevices } from '@waterfallmusic/sdk/midi-effects'
    ${rule}
    export const studioInputs = musicInstruments.flatMap(id => {
      const bus = mixerBuses.find(bus => bus.id === instruments[id].bus)
      return bus && id !== 'wf33' ? [[id, studioModes(bus.id)[0]]] : []
    })
  `)
  const rows = new Map()
  const add = (key, facts, presets = []) => {
    const same = preset => preset.facts.join() === facts.join()
    rows.set(key, { facts, presets: Object.fromEntries(presets.filter(p => !same(p)).map(p => [p.name, p.facts])) })
  }
  for (const key of ['px', 'roll']) add(key, ['makesNotes'])
  // Both receivers return silence for an empty score. See receiver.ts and sampler.ts.
  for (const key of ['wf33', 'sampler']) add(key, ['needsNotes', 'makesSound'])
  for (const id of Object.keys(api.midiDevices)) add('chain:' + id, ['needsNotes', 'sendsNotes'])
  const measure = measureChain(api, rate)
  for (const d of api.deviceBank.values())
    // As somebody adds it.
    add('chain:' + d.id, measure(d, api.defaultsFor(d)), d.presets.map(({ name, patch }) => ({ name, facts: measure(d, api.patchFor(d, patch)) })))
  for (const [id, g] of Object.entries(api.generators)) {
    const initial = api.generatorDefaults(g)
    add('generator:' + id, measureGenerator(g, initial), g.presets.map(({ name, patch }) => ({ name, facts: measureGenerator(g, { ...initial, ...patch }) })))
  }
  for (const [id, d] of Object.entries(api.devices)) {
    const initial = api.rackDefaults(d)
    add('constellation:' + id, rackFacts(d, initial), d.presets.map(({ name, patch }) => ({ name, facts: rackFacts(d, { ...initial, ...patch }) })))
  }
  for (const [id, mode] of api.studioInputs)
    add('studio:' + id, [mode === 'free' ? 'playsItself' : 'needsNotes', 'makesSound'])
  return { rows, api }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { rows } = await measureDevices(Number(process.argv[2]) || undefined)
  const groups = new Map()
  for (const [key, { facts }] of rows) {
    const [bank, id = ''] = key.split(':')
    const kinds = groups.get(facts.join(' ')) ?? new Map()
    groups.set(facts.join(' '), kinds.set(bank, [...(kinds.get(bank) ?? []), id]))
  }
  for (const [facts, banks] of groups) {
    console.log(facts || '(nothing found)')
    for (const [bank, ids] of banks) console.log('  ' + bank + ': ' + ids.join(' '))
  }
  for (const [key, { presets }] of rows)
    for (const [name, facts] of Object.entries(presets)) console.log(`${key} | ${name} | ${facts.join(' ')}`)
}
