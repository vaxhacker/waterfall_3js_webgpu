import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const bundle = (contents, metafile = false) => build({
  stdin: { resolveDir: process.cwd(), contents }, format: 'esm', platform: 'node', bundle: true, write: false, metafile,
  banner: { js: `
    const window = new EventTarget(), addEventListener = window.addEventListener.bind(window)
    class HTMLInputElement {}
    export class PointerEvent {}
    export class KeyboardEvent {
      constructor(currentTarget) { this.currentTarget = currentTarget; this.key = 'Escape' }
      preventDefault() {}
      stopPropagation() {}
    }
  ` },
})
const { outputFiles } = await bundle(`
  export * from './packages/waterfall-core/src/sim/arrival'
  export { LayerFaders } from './packages/waterfall-core/src/ui/layer-faders'
  export { SceneGesture } from './packages/waterfall-core/src/ui/scene-gesture'
  export { mixerUndo, canUndoMix } from './packages/waterfall-core/src/ui/mixer-undo'
  export { mixerBuses } from './packages/waterfall-core/src/sim/mixer'
  export { modulate } from './packages/waterfall-core/src/sim/modulation'
  export { validateSettings } from './packages/waterfall-core/src/sim/config'
  export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
  export { defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
  export { bank, readySounds } from './build/ready-sounds.mjs'
`)
const { PointerEvent, KeyboardEvent, LayerFaders, SceneGesture, mixerUndo, canUndoMix, sourceOn,
  validateSettings, modulate, applyPatch, arrival, arrive, bank, carryArrivals, copyParkedLevels, followParkedLevels, setSavedSwitch, savedSwitch, instrumentPower, sourcePower, defaults, forgetArrivals, levelUndo, levelsTaken, mixerBuses, playing, preset, presets,
  rememberArrivals, restoreArrivals, readySounds } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const measured = JSON.parse(await readFile('packages/waterfall-core/src/sim/arrival-levels.json', 'utf8'))
const loudness = (key, name, level) => measured[key][name] + 20 * Math.log10(level / 100)
const stripOf = (key) => mixerBuses.find(({ sources }) => sources.includes(key)).id

function stoppedFalls() {
  const owner = {}, strip = mixerBuses.find(strip => strip.id === 'Falls')
  const start = { ...preset(0), audioRoar: 57, audioSpray: 18, audioDrops: 21 }
  const panel = Object.assign(new EventTarget(), { settings: start, scene: owner, addController() {}, requestUpdate() {} })
  const apply = patch => {
    levelsTaken(patch, owner)
    panel.settings = applyPatch(panel.settings, patch)
    followParkedLevels(owner, panel.settings)
  }
  panel.addEventListener('tune', e => apply(e.detail))
  apply(sourcePower(start, strip, false, owner))
  const check = () => {
    assert.equal(sourceOn(panel.settings, strip), false)
    apply(sourcePower(panel.settings, strip, true, owner))
    assert.deepEqual(strip.sources.map(k => panel.settings[k]), [57, 18, 21])
  }
  return { panel, strip, apply, check }
}

test('Falls stays off after cancelling a layer drag and keeps the parked balance', () => {
  for (const end of ['Escape', 'pointercancel', 'return to zero', 'another layer']) {
    const { panel, strip, apply, check } = stoppedFalls()
    const faders = new LayerFaders(panel, new SceneGesture(panel))
    const input = new EventTarget(), key = 'audioRoar'
    const pointer = type => Object.assign(new PointerEvent(), { type, currentTarget: input, pointerId: 7 })
    faders.press(pointer('pointerdown'), key, 0)
    input.valueAsNumber = 19
    faders.change({ currentTarget: input }, key, 0)
    assert.equal(sourceOn(panel.settings, strip), true)
    if (end === 'return to zero') {
      input.valueAsNumber = 0
      faders.change({ currentTarget: input }, key, 19)
    }
    if (end === 'another layer') apply({ audioSpray: 35 })
    faders.release(end === 'Escape' ? new KeyboardEvent(input) : pointer('pointercancel'), key)
    if (end === 'another layer') {
      assert.equal(panel.settings.audioSpray, 35)
      assert.equal(panel.settings.fallsOff, null)
    } else check()
  }
})

test('undoing an audible mixer preset restores Falls power as well as the faders', () => {
  const { panel, apply, check } = stoppedFalls()
  const before = panel.settings, sound = { audioRoar: 42, audioSpray: 13, audioDrops: 9 }
  const levels = levelUndo(panel.scene, sound)
  apply(sound)
  const edit = mixerUndo(before, sound, panel.settings, levels)
  assert.ok(canUndoMix(edit, panel.settings))
  apply(edit.levels(edit.links.include(edit.before)))
  check()
})

test('multi-source power follows one visit through unrelated edits and never leaks an identical frame', () => {
  const a = {}, b = {}, resumed = {}
  const falls = mixerBuses.find(strip => strip.id === 'Falls')
  const loud = { ...defaults, audioRoar: 53, audioSpray: 29, audioDrops: 31 }
  const quiet = { ...loud, ...sourcePower(loud, falls, false, a) }
  copyParkedLevels(loud, quiet, a)
  const moved = { ...quiet, mist: 11 }
  copyParkedLevels(quiet, moved, a)
  const levels = { audioRoar: 53, audioSpray: 29, audioDrops: 31 }
  assert.deepEqual(sourcePower(moved, falls, true, a), levels)
  assert.equal(sourcePower(moved, falls, true, b).audioSpray, undefined)
  carryArrivals(a, resumed)
  assert.deepEqual(sourcePower(moved, falls, true, resumed), levels)

  const manual = { ...moved, audioDrops: 4 }
  copyParkedLevels(moved, manual, resumed)
  const zero = { ...manual, audioDrops: 0 }
  copyParkedLevels(manual, zero, resumed)
  assert.equal(sourcePower(zero, falls, true, resumed).audioDrops, undefined)
})

test('closed strips keep their own levels until a later edit brings each one back', () => {
  const owner = {}, other = {}
  const falls = mixerBuses.find(strip => strip.id === 'Falls')
  const pan = mixerBuses.find(strip => strip.sources.includes('audioSteel'))
  let written = { ...defaults, audioRoar: 51, audioSpray: 24, audioDrops: 38, audioSteel: 93 }
  const apply = patch => {
    written = { ...written, ...patch }
    followParkedLevels(owner, written)
  }
  for (const strip of [falls, pan]) apply(sourcePower(written, strip, false, owner))
  apply({ mist: 17 })
  apply({ audioLevel: 48 })
  followParkedLevels(other, written)
  assert.equal(sourcePower(written, falls, true, other).audioSpray, undefined)
  assert.deepEqual(sourcePower(written, falls, true, owner), { audioRoar: 51, audioSpray: 24, audioDrops: 38 })
  const lastDrawn = written
  apply({ audioDrops: 2 })
  apply({ audioDrops: 0 })
  // A visible Mixer and its linked strips can skip the raised frame.
  copyParkedLevels(lastDrawn, written, owner)
  assert.equal(sourcePower(written, falls, true, owner).audioDrops, undefined)
  assert.equal(sourcePower(written, pan, true, owner).audioSteel, 93)
  // Clearing the last parked strip must also stay cleared across a late render.
  const lastSteel = written
  apply({ audioSteel: 2 })
  apply({ audioSteel: 0 })
  copyParkedLevels(lastSteel, written, owner)
  assert.equal(sourcePower(written, pan, true, owner).audioSteel, arrival(written, 'audioSteel'))
})

test('a device switch follows Undo until another editor turns up the saved source', () => {
  const owner = {}, resumed = {}, step = {}, key = 'audioWf33'
  const state = { level: 61 }
  const off = { ...defaults, [key]: 0 }
  setSavedSwitch(owner, key, state)
  followParkedLevels(owner, off)
  assert.equal(savedSwitch({}, key), undefined)
  carryArrivals(owner, resumed)
  assert.deepEqual(savedSwitch(resumed, key), state)
  rememberArrivals(step, resumed)
  followParkedLevels(resumed, { ...off, [key]: 48 })
  followParkedLevels(resumed, off)
  assert.equal(savedSwitch(resumed, key), undefined, 'a fade to zero does not revive the old level')
  restoreArrivals(step, resumed)
  assert.deepEqual(savedSwitch(resumed, key), state, 'Undo restores the original source level')
})

test('every source and every ready-made sound has been measured', () => {
  assert.deepEqual(Object.keys(measured).sort(), [...new Set(bank.map(({ key }) => key))].sort())
  for (const { key, name } of bank)
    assert.ok(measured[key][name] > -60 && measured[key][name] < 0, `${key} ${name || 'as it starts'}: ${measured[key][name]}`)
  // The first two sound only with macaws or a water forge in the scene. DTMF
  // has not been measured: its window brings its own volume.
  for (const { id, sources } of mixerBuses) for (const key of sources)
    assert.ok(measured[key] || ['audioMacaw', 'audioHammer', 'audioDtmf'].includes(key), `${id} has ${key}`)
})

test('over the usual water every sound comes in equally loud', () => {
  const water = playing(defaults), found = []
  for (const [key, sounds] of Object.entries(readySounds)) {
    if (key === 'audioField') continue
    for (const { name } of sounds) {
      const level = arrival(defaults, key, name), against = loudness(key, name, level) - water
      // PAN•FORD plays deep sines, which come in 6 LU higher.
      if (level < 80) found.push([against - (key === 'audioPanFord' ? 6 : 0), `${key} ${name} ${level}`])
      else assert.ok(level === 80 && against < -7, `${key} ${name} could be louder`)
    }
  }
  found.sort(([a], [b]) => a - b)
  assert.ok(found[0][0] > -9 && found.at(-1)[0] < -5, `${found[0]} … ${found.at(-1)}`)
  assert.ok(found.at(-1)[0] - found[0][0] < 1.5, `${found[0]} … ${found.at(-1)}`)
})

test('the level follows what already plays, and the strip that is muted does not count', () => {
  const quiet = applyPatch(defaults, { audioRoar: 20, audioSpray: 10, audioDrops: 5, audioField: 0 })
  assert.ok(arrival(quiet, 'audioSynth') < arrival(defaults, 'audioSynth'))
  const muted = applyPatch(defaults, { audioMixFallsMute: 1, audioMixFieldMute: 1 })
  assert.equal(playing(muted), -Infinity)
  const alone = arrival(muted, 'audioSynth')
  assert.ok(alone > 0 && alone <= arrival(quiet, 'audioSynth'), 'alone it is still heard')
  assert.equal(arrival({ ...defaults, audioSynth: 90 }, 'audioSynth'), arrival(defaults, 'audioSynth'), 'its own old level does not count')
})

test('unmeasured arrivals reserve extra headroom over a loud scene', () => {
  const key = 'audioSynth'
  const loudest = Object.keys(measured[key]).sort((a, b) => measured[key][b] - measured[key][a])[0]
  const full = applyPatch(defaults, { audioMixFallsDry: 3, audioMixFieldDry: 3 })
  const named = arrival(defaults, key, loudest)
  assert.equal(arrival(defaults, key), named)
  assert.equal(arrival(full, key, loudest), named)
  assert.equal(arrival(full, key), Math.round(named * 10 ** (-3 / 20)))
  assert.equal(arrival(full, key, 'custom'), arrival(full, key))
})

test('continuous noise leaves 1 dB for an already loud mix and keeps a manual level', () => {
  const key = 'audioNoiseMachine', name = 'White noise'
  const full = applyPatch(defaults, { audioMixFallsDry: 3, audioMixFieldDry: 3 })
  const usual = arrival(defaults, key, name)
  assert.equal(arrival(full, key, name), Math.round(usual * 10 ** (-1 / 20)))
  assert.deepEqual(arrive({ ...full, [key]: 37 }, key, name, {}, undefined, {}), {})
})

test('at the edge of a full mix the next fader step keeps the new part audible', () => {
  const full = applyPatch(defaults, { audioRoar: 89, audioSpray: 100, audioMixFallsDry: 3 })
  const key = 'audioPad', name = 'Blue hour', level = arrival(full, key, name)
  const floor = playing(full, key) - 14
  assert.ok(loudness(key, name, level - 1) <= floor && loudness(key, name, level) > floor)
  assert.equal(level, arrival(defaults, key, name) + 1)
})

test('each one that joins stays near the others and the sum does not run away', () => {
  let s = defaults
  const before = playing(s), keys = Object.keys(readySounds).filter((key) => key !== 'audioField')
  for (const key of keys) {
    const [{ name }] = readySounds[key], rest = playing(s, key), level = arrival(s, key, name), own = loudness(key, name, level)
    if (level < 80) assert.ok(own < rest && own > rest - 14, `${key} is ${(own - rest).toFixed(1)} against the others`)
    s = applyPatch(s, { [key]: level })
  }
  assert.ok(playing(s) - before < 8, `${keys.length} instruments add ${(playing(s) - before).toFixed(1)} dB`)
})

test('only a silent instrument, or one that nobody has set, takes a level', () => {
  forgetArrivals()
  const sound = { audioCityTone: 40 }, [first, second] = readySounds.audioCity.map(({ name }) => name)
  assert.deepEqual(arrive({ ...defaults, audioCity: 31 }, 'audioCity', first, sound), sound, 'a level of the scene stays')
  assert.deepEqual(arrive({ ...defaults, routes: { audioCity: 1 } }, 'audioCity', first, sound), sound, 'an LFO has it')
  const target = { key: 'audioCity', low: 0, high: 50, home: 0, at: 50, curve: 1 }
  const linked = { ...defaults, audioCity: 0, macroMap: [{ label: 'City', targets: [target] }], routes: { macro1: 1 } }
  assert.deepEqual(arrive(linked, 'audioCity', first, sound), sound, 'a routed macro has it, even at zero')
  let s = applyPatch(defaults, arrive(defaults, 'audioCity', first, sound))
  assert.equal(s.audioCity, arrival(defaults, 'audioCity', first))
  assert.equal(s.audioCityTone, 40)
  const next = arrive(s, 'audioCity', second, sound)
  levelsTaken(next)
  assert.equal(next.audioCity, arrival(defaults, 'audioCity', second), 'the next sound finds its own')
  s = applyPatch(s, next)
  // Somebody moves it, even back to where it was: from now on it stays.
  levelsTaken({ audioCity: s.audioCity + 9 })
  levelsTaken({ audioCity: s.audioCity })
  assert.deepEqual(arrive(s, 'audioCity', first, sound), sound)
  const again = applyPatch(defaults, arrive(defaults, 'audioCity', first, sound))
  forgetArrivals()
  assert.deepEqual(arrive(again, 'audioCity', second, sound), sound, 'a scene that brings the same number keeps it')
})

test('Undo goes back to a level that came from here, and what a hand has set stays', () => {
  const key = 'audioNoise', own = arrival(defaults, key, 'Sheet brass')
  const pick = (s, name) => {
    const patch = arrive(s, key, name, {})
    levelsTaken(patch)
    return applyPatch(s, patch)
  }
  const hand = (s, level) => {
    levelsTaken({ [key]: level })
    return applyPatch(s, { [key]: level })
  }
  const step = {}
  const start = () => {
    forgetArrivals()
    const first = pick(defaults, 'Wire whistle')
    rememberArrivals(step)
    return first
  }
  let s = start()
  pick(s, 'Steady hiss')
  restoreArrivals(step)
  assert.equal(pick(s, 'Sheet brass')[key], own, 'after Undo of a pick')
  s = start()
  hand(s, 20)
  restoreArrivals(step)
  assert.equal(pick(s, 'Sheet brass')[key], own, 'after Undo of the fader')
  s = start()
  assert.equal(pick(hand(s, 33), 'Sheet brass')[key], 33)
  assert.equal(pick(hand(s, s[key]), 'Sheet brass')[key], s[key], 'the same number by hand')
  forgetArrivals()
})

test('local preset Undo restores its own fitted source without claiming other strips', () => {
  const owner = {}, key = 'audioNoise', other = 'audioCity'
  const falls = mixerBuses.find(strip => strip.id === 'Falls')
  let s = { ...defaults, audioRoar: 47, audioSpray: 63, audioDrops: 37, [key]: 0, [other]: 0 }
  const apply = patch => {
    levelsTaken(patch, owner)
    s = applyPatch(s, patch)
    followParkedLevels(owner, s)
  }
  const choose = name => arrive(s, key, name, {}, undefined, owner)
  apply(choose('Wire whistle'))
  const first = s[key]
  const brass = choose('Sheet brass')
  const undo = levelUndo(owner, brass)
  apply(brass)
  assert.notEqual(s[key], first)
  apply(sourcePower(s, falls, false, owner))
  apply(arrive(s, other, readySounds[other][0].name, {}, undefined, owner))
  apply(undo({ [key]: first }))
  assert.deepEqual(sourcePower(s, falls, true, owner), { audioRoar: 47, audioSpray: 63, audioDrops: 37 })
  assert.equal(choose('Sheet brass')[key], arrival(s, key, 'Sheet brass'))
  assert.ok(other in arrive(s, other, readySounds[other][1].name, {}, undefined, owner))
})

test('a local inverse restores parked layers and the switch, never a newer manual choice elsewhere', () => {
  const owner = {}, key = 'audioWf33', other = 'audioNoise'
  const falls = mixerBuses.find(strip => strip.id === 'Falls')
  let s = { ...defaults, audioRoar: 51, audioSpray: 27, audioDrops: 39, [key]: 0, [other]: 0 }
  const apply = patch => {
    levelsTaken(patch, owner)
    s = applyPatch(s, patch)
    followParkedLevels(owner, s)
  }
  const state = { level: 19, muted: true }
  setSavedSwitch(owner, key, state)
  apply(sourcePower(s, falls, false, owner))
  apply(arrive(s, other, 'Wire whistle', {}, undefined, owner))
  const undo = levelUndo(owner)
  apply({ [key]: 56, audioRoar: 4 })
  assert.equal(savedSwitch(owner, key), undefined)
  apply({ [other]: s[other] })
  apply(undo({ [key]: 0, audioRoar: 0 }))
  assert.deepEqual(savedSwitch(owner, key), state)
  assert.deepEqual(sourcePower(s, falls, true, owner), { audioRoar: 51, audioSpray: 27, audioDrops: 39 })
  assert.deepEqual(arrive(s, other, 'Sheet brass', {}, undefined, owner), {})
})

test('strip power keeps a fitted level automatic through an off and on cycle', () => {
  const owner = {}, key = 'audioNoise'
  const strip = mixerBuses.find(item => item.sources.includes(key))
  let settings = defaults
  const apply = patch => {
    levelsTaken(patch, owner)
    settings = applyPatch(settings, patch)
    followParkedLevels(owner, settings)
  }
  apply(arrive(settings, key, 'Wire whistle', {}, undefined, owner))
  const first = settings[key]
  apply(sourcePower(settings, strip, false, owner))
  assert.equal(settings[key], 0)
  apply(sourcePower(settings, strip, true, owner))
  assert.equal(settings[key], first)
  apply(arrive(settings, key, 'Sheet brass', {}, undefined, owner))
  assert.equal(settings[key], arrival(defaults, key, 'Sheet brass'))
  assert.notEqual(settings[key], first)
})

test('a strip that is turned up and a sound without a name do not come in louder', () => {
  const up = applyPatch(defaults, { audioMixSynthDry: 6 }), heard = (s, name) => loudness('audioSynth', 'Two panes', arrival(s, 'audioSynth', name))
  assert.ok(heard(up, 'Two panes') + 6 < heard(defaults, 'Two panes') + .5)
  for (const { name } of readySounds.audioSynth) assert.ok(loudness('audioSynth', name, arrival(defaults, 'audioSynth')) < -24.5, name)
})

test('scenes and the sound engine know nothing of it', async () => {
  const { metafile } = await bundle(`export { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'; export { presets } from './packages/waterfall-core/src/sim/settings'; export * from './packages/waterfall-core/src/sim/random'`, true)
  assert.deepEqual(Object.keys(metafile.inputs).filter((path) => path.includes('arrival')), [])
  assert.ok(presets.length > 500 && preset(0))
})

// Pick two different automatic levels in a quiet mix. The same number
// entered by hand on another deck must remain independent in each app.
const quiet = { ...defaults, ...Object.fromEntries(mixerBuses.flatMap(({ sources }) => sources.map(key => [key, 0]))) }
for (const [key, current, later] of [
  ['audioTekher', 'Fault line', 'Iron teeth'],
  ['audioBrin', 'Perihelion', 'In the reeds'],
  ['audioDidgeridoo', 'Long tube', 'High tongue'],
  ['audioNoise', 'Wire whistle', 'Sheet brass'],
  ['audioSpirit', 'Fixed star', 'Whiteout'],
  ['audioRainmaker', 'Glass seeds', 'Monsoon'],
  ['audioSankyoku', 'Silk fan', 'Herons'],
  ['audioSteel', 'Sea breeze', 'By hand'],
  ['audioInfinity', 'Slipstream', 'Night Swim'],
]) test(`${key} keeps automatic and manual levels separate across equal decks`, () => {
  const a = {}, b = {}
  const pick = (owner, settings, sound) => {
    assert.ok(measured[key][sound], sound)
    const patch = arrive(settings, key, sound, {}, undefined, owner)
    levelsTaken(patch, owner)
    return applyPatch(settings, patch)
  }
  const first = pick(a, quiet, current)
  const step = {}
  rememberArrivals(step, a)
  const second = { ...first }
  const next = arrival(first, key, later)
  assert.notEqual(next, first[key])
  assert.equal(pick(b, second, later)[key], second[key], 'B brought this level with it')
  levelsTaken({ [key]: first[key] }, b)
  assert.equal(pick(a, first, later)[key], next, 'A still has its automatic level')
  const resumed = {}
  carryArrivals(a, resumed)
  // Moving to a new token carries the current step. Undo restores the
  // previous step with its own automatic level, even if B has that number.
  assert.equal(pick(resumed, { ...first, [key]: next }, current)[key], first[key])
  levelsTaken({ [key]: first[key] }, resumed)
  assert.equal(pick(resumed, first, later)[key], first[key], 'a hand now owns the matching level')
  restoreArrivals(step, resumed)
  assert.equal(pick(resumed, first, later)[key], next, 'Undo can resume A with a new token')
  levelsTaken({ [key]: next }, resumed)
  assert.equal(pick(resumed, { ...first, [key]: next }, current)[key], next, 'a deliberate edit sticks')
})

test('stopping a modulated instrument leaves the mixer and its routes intact, including after reload', () => {
  for (const id of ['PanFord', 'LeakyPipe', 'Wf33', 'Wf2080']) {
    const strip = mixerBuses.find(b => b.id === id), key = strip.sources[0], owner = {}
    const s = { ...defaults, [key]: 0, routes: { [key]: 16 }, routeAmounts: { [key]: { 16: 1 } },
      audioMixFallsSolo: 1, audioTapeASolo: 1, ['audioMix' + id + 'Dry']: -60, ['audioMix' + id + 'Mute']: 1 }
    assert.ok(sourceOn(s, strip))
    assert.ok(modulate(s, 1, 1)[key] > 0, key)
    const off = sourcePower(s, strip, false, owner)
    assert.deepEqual(off, { [key]: 0, stoppedVoices: [key] })
    const quiet = validateSettings(JSON.parse(JSON.stringify(applyPatch(s, off))))
    assert.equal(modulate(quiet, 1, 1)[key], 0)
    assert.equal(sourceOn(quiet, strip), false)
    for (const token of [owner, {}]) {
      const on = sourcePower(quiet, strip, true, token)
      assert.deepEqual(on, { stoppedVoices: null })
      const next = applyPatch(quiet, on)
      assert.equal(next[key], 0)
      assert.ok(modulate(next, 1, 1)[key] > 0)
      assert.deepEqual(next.routes, s.routes)
      assert.deepEqual(next.routeAmounts, s.routeAmounts)
    }
    assert.equal(applyPatch(quiet, { [key]: 33 }).stoppedVoices, null)
  }
  for (const stoppedVoices of [[], ['audioLevel'], ['audioWf33', 'audioWf33'], 'audioWf33'])
    assert.throws(() => validateSettings({ ...defaults, stoppedVoices }), /instrument power/)
})

test('instrument and Mixer source switches resume each other at the remembered level', () => {
  for (const id of ['PanFord', 'LeakyPipe', 'Wf33', 'Wf2080']) {
    const strip = mixerBuses.find(bus => bus.id === id)
    const key = strip.sources[0]
    const owner = {}
    const s = { ...defaults, [key]: 39, ['audioMix' + id + 'Mute']: 1, audioTapeBSolo: 1 }
    const off = instrumentPower(s, key, false, owner)
    assert.deepEqual(off, { [key]: 0 })
    const quiet = applyPatch(s, off)
    assert.deepEqual(sourcePower(quiet, strip, true, owner), { [key]: 39 })
    const next = { ...s, [key]: 28 }
    const stopped = sourcePower(next, strip, false, owner)
    assert.deepEqual(instrumentPower(applyPatch(next, stopped), key, true, owner), { [key]: 28 })
  }
})
