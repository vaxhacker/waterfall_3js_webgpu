import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { octopusChecks } from './octopus-checks.mjs'
import { macroMatrix } from './macro-matrix.mjs'
import { macroAudit } from './macro-audit.mjs'
import { musicMacroChecks } from './music-macros.mjs'
import { macroPresetChecks } from './macro-presets.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'settings',
      'macros',
      'octopus',
      'signal-mix',
      'scene-signals',
      'edit-links',
      'flashes',
      'arrival',
      'rack-edit',
      'macro-dials',
      'material-edits',
      'legacy-controls',
      'macro-recipes',
      'rock-slide',
      'macro-library',
      'macro-gestures',
      'macro-layouts',
      'macro-players',
      'macro-backing',
      'designer',
      'macro-presets',
      'macro-scores',
      'lens',
      'close-focus',
      'thermal',
      'suspended',
      'discharge',
      'random',
      'config',
      'recipe',
      'camera',
      'modulation',
      'dynamics',
      'share',
      'tours',
      'slides',
      'crossfader',
      '../gpu/creepers',
      '../ui/catalog',
      '../ui/paths',
    ]
      .map((name) => 'export * from "./packages/waterfall-core/src/sim/' + name + '"')
      .concat('export { availableEffects } from "./packages/waterfall-core/src/sim/effect-chains"',
        'export { copyValues } from "./packages/waterfall-core/src/sim/frames"',
        'export { deviceKeys } from "./packages/waterfall-core/src/sim/insert-design"',
        'export { deviceControls } from "./packages/waterfall-core/src/sim/vintage-effects"',
        'export { starting, vintageUnits } from "./packages/waterfall-core/src/sim/vintage-design"',
        'export { default as formerSettings } from "./packages/waterfall-core/src/sim/removed-scenes.json"')
      .join('\n'),
  },
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
  target: 'es2022',
  loader: { '.bin': 'binary' },
})
const m = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const { macroKeys, macros, applyPatch, preset, modulate, validateSettings } = m
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`)

octopusChecks(m)

test('Towers on 28.8 shapes the visible facets and drum fills with the third fader', () => {
  const index = m.presets.findIndex(({ name }) => name === 'Towers on 28.8')
  const s = preset(index)
  assert.equal(s.checkerFloor, 0)
  const targets = macros(s)[2].targets.map(t => t.key)
  assert.ok(targets.includes('vrFacet'))
  assert.ok(targets.includes('audioBreaks'))
  const low = applyPatch(s, { macro3: 0 })
  const high = applyPatch(s, { macro3: 100 })
  assert.ok(low.vrFacet < high.vrFacet)
  assert.ok(low.audioBreaks < high.audioBreaks)

  const old = m.restorePatch(index, { $mix: 1, spray: 42 }, assert.fail)
  assert.ok(old.checkerFloor > 0)
  assert.ok(macros(old)[2].targets.some(t => t.key === 'floorSpin'))
})

test('audio-only patches can omit Octopus, its lanes and the scene bank independently', () => {
  const carrier = key => key === 'audioCarrier'
  const deck = { audioArea: 0, macroMap: [], routes: {} }
  assert.equal(m.hasMacroRoute(deck, carrier), false)
  assert.equal(m.hasMacroRoute({ routes: { macro1: 1 } }, carrier), false)
  assert.equal(m.routedDial({}, 'audioCarrier'), false)
  assert.equal(m.automated({ routes: { audioCarrier: 1 } }, 'audioCarrier'), true)
  const targets = [{ key: 'audioCarrier' }]
  const macro = { macroMap: [{ targets }], routes: { macro1: 1 } }
  assert.equal(m.hasMacroRoute(macro, carrier), true)
  const arm = { octopus: { source: 'flow', targets }, routes: { flow: 16 } }
  assert.equal(m.hasMacroRoute(arm, carrier), true)
  assert.equal(m.routedDial(arm, 'audioCarrier'), true)
  assert.equal(m.hasMacroRoute({ ...arm, chainLanes: { flow: 33 } }, carrier), false)
})

test('direct routes and arms skip factory lookup for both page and terrain queries', () => {
  const s = {
    routes: { flow: 1, macro1: 1 },
    octopus: { source: 'flow', targets: [{ key: 'mossSpread' }] },
    get macroMap() { throw Error('already driven directly') },
  }
  assert.equal(m.automated(s, 'flow'), true)
  assert.equal(m.hasMacroRoute(s, key => key === 'mossSpread'), true)
  assert.equal(m.routedDial(s, 'mossSpread'), true)
})

test('a routed automatic bank reports indirect destinations without changing the saved scene', () => {
  const s = { ...preset(0), macroMap: [], routes: { macro1: 1 } }
  const source = macros(s)[0].targets[0].key
  const key = source === 'audioCity' ? 'mist' : 'audioCity'
  const at = applyPatch(s, m.setSource(s, source))
  const linked = applyPatch(at, m.addArm(at, key))
  assert.equal(m.automated(linked, source), true)
  assert.equal(m.automated(linked, key), true)
  assert.equal(m.hasMacroRoute(linked, k => k === key, 1), true)
  assert.equal(m.hasMacroRoute(linked, k => k === key, 16), false)
  assert.equal(linked.macroMap.length, 0)
  assert.equal(m.automated({ ...linked, routes: {} }, key), false)
})

macroMatrix(m)
macroAudit(m)
macroPresetChecks(m)
musicMacroChecks(m)

test('every scene has eight picture gestures and up to four independent sound faders with two-sided travel and an exact neutral position', () => {
  const styles = new Set()
  m.presets.forEach(({ name }, i) => {
    const s = preset(i)
    const slots = macros(s)
    assert.ok(slots.length >= 8 && slots.length <= macroKeys.length, name)
    assert.equal(new Set(slots.map((slot) => slot.label)).size, slots.length, name)
    assert.deepEqual(m.readMacros(slots), slots, name)
    const keys = new Set()
    for (const { label, targets } of slots) {
      styles.add(label)
      assert.ok(targets.length >= 2, name + ' ' + label)
      assert.ok(
        targets.some((t) => t.low !== t.home),
        `${name} ${label} has no left travel`,
      )
      assert.ok(
        targets.some((t) => t.high !== t.home),
        `${name} ${label} has no right travel`,
      )
      for (const target of targets) {
        const { key, low, high } = target
        assert.ok(m.assignable(key) && !keys.has(key), name + ' ' + key)
        assert.ok(!m.isMacro(key))
        assert.equal(m.targetValue(target, 50), s[key])
        assert.equal(m.targetValue(target, 0), low, key)
        assert.equal(m.targetValue(target, 100), high, key)
        assert.notEqual(low, high, name + ' ' + label + ' ' + key)
        // A full seven-bit controller sweep must stay monotone even for
        // inverted or clipped ranges and discrete integer controls.
        let previous = low
        for (let n = 1; n <= 127; n++) {
          const next = m.targetValue(target, (100 * n) / 127)
          assert.ok(low < high ? next >= previous : next <= previous, key)
          previous = next
        }
        keys.add(key)
      }
    }
    const full = applyPatch(s, Object.fromEntries(macroKeys.map((k) => [k, 100])))
    const empty = applyPatch(full, Object.fromEntries(macroKeys.map((k) => [k, 0])))
    for (const { targets } of slots)
      for (const t of targets) {
        assert.equal(full[t.key], t.high, t.key)
        assert.equal(empty[t.key], t.low, t.key)
      }
    const reset = applyPatch(empty, m.sceneMasters.defaults)
    assert.deepEqual(reset, { ...s, macroMap: slots }, name)
    if (i % 16 === 0) for (const end of [full, empty]) assert.deepEqual(validateSettings(end), end, name)
  })
  assert.ok(styles.size >= 28)
})

test('reversed, curved, integer and viscosity targets share bounds and never change a different assignment', () => {
  const s = { ...preset(0), flow: 12, viscosity: 10 }
  const target = { ...m.makeTarget(s, 'macro1', 'flow'), low: 24, high: 0, curve: 2 }
  assert.equal(m.targetValue(target, 25), 15)
  assert.equal(m.targetValue(target, 75), 9)
  const log = { ...target, key: 'viscosity', low: 1, home: 10, high: 1000, curve: 1 }
  close(m.targetValue(log, 75), 100)
  assert.equal(m.targetValue({ ...target, key: 'birds' }, 61), 11)
  for (const at of [0, 50, 100]) {
    const anchor = m.makeTarget({ ...s, macro2: at }, 'macro2', 'viscosity')
    assert.equal(m.targetValue(anchor, at), 10)
    for (const pct of [0, 20, 87, 100]) assert.ok(Number.isFinite(m.targetValue(anchor, pct)))
  }
  const a = applyPatch(s, { macro1: 70 })
  const b = applyPatch(a, { flow: 15.125 })
  const c = applyPatch(b, { macro1: 70.01 })
  assert.ok(c.flow > 15.125 && c.flow < 15.135)
  const restored = applyPatch(c, { macro1: 70 })
  assert.equal(restored.flow, 15.125)
  assert.equal(restored.lip, a.lip)
  assert.equal(s.flow, 12)
  assert.equal(s.macroMap.length, 0)
})

const custom = () => {
  const s = { ...preset(0), flow: 12, rateA: 1, depthA: 10, phaseA: 0, shapeA: 'Square', chainDepth: 50 }
  const macroMap = macroKeys.map((key) => ({ label: key, targets: [] }))
  macroMap[0].targets = [
    { ...m.makeTarget(s, 'macro1', 'flow'), low: 2, high: 22 },
    { ...m.makeTarget(s, 'macro1', 'rateA'), low: 0.1, high: 4 },
    m.makeTarget(s, 'macro1', 'audioTapeBLevel'),
  ]
  return { ...s, macroMap }
}
test('macro and direct routes combine in one order. Sidechain feedback is fixed-clock and survives saving', async () => {
  const base = custom()
  const a = { ...base, routes: { flow: 1, macro1: 16 } }
  const b = { ...structuredClone(base), routes: { macro1: 16, flow: 1 } }
  const x = modulate(a, 0, 0.25)
  assert.equal(x.macro1, 75)
  close(x.flow, 17 + 2.4)
  assert.equal(x.rateA, 2.5)
  assert.ok(x.audioTapeBLevel > base.audioTapeBLevel)
  assert.deepEqual(x, modulate(b, 0, 0.25))
  const sim = new m.Simulation()
  for (let i = 0; i < 50; i++) m.advanceLive(sim, 1 / 50, a, m.liveSettings(a, sim, 0.25), { value: 0.25 })
  const end = m.liveSettings(a, sim, 0)
  close(end.lfoClock.cycles[0], 2.5)
  const json = m.sceneJSON(a, new m.CameraRig(), sim, 0)
  const url = await m.shareURL(json, m.playSite)
  const next = new m.Simulation()
  const { settings } = m.restoreScene(await m.readShare(new URL(url).hash), new m.CameraRig(), next)
  assert.deepEqual(settings.macroMap, base.macroMap)
  close(m.liveSettings(settings, next).lfoClock.cycles[0], end.lfoClock.cycles[0])
  const lfo = { ...base, routes: { macro1: 1 } }
  const mod = modulate(lfo, 1)
  assert.notEqual(mod.lfoClock.cycles[0], base.rateA)
  assert.deepEqual(mod, validateSettings(mod))
  close(mod.flow, m.targetValue(base.macroMap[0].targets[0], mod.macro1))
})

test('macro links retain exactly the recalled controls in tours, scene URLs, and A/B slots', async () => {
  const s = applyPatch(custom(), { macro1: 32.4 })
  const patch = m.unpackMacros(m.packMacros(s))
  assert.deepEqual(
    {
      ...preset(0),
      ...patch,
      rateA: s.rateA,
      shapeA: s.shapeA,
      depthA: s.depthA,
      phaseA: s.phaseA,
      chainDepth: s.chainDepth,
    },
    s,
  )
  const cue = { ...m.cue(m.presets[0].name, 2, 'Cut'), settings: s }
  const tour = { name: 'Test macros', loop: false, cues: [cue] }
  const round = await m.readTour(new URL(await m.tourURL(tour, m.playSite)).hash)
  assert.deepEqual(round.cues[0].settings, s)
  const mix = new m.Crossfader({ index: 0, settings: s }, 2)
  mix.seek(0.34)
  const saved = m.Crossfader.restore(mix.serialize())
  assert.deepEqual(saved.active.settings, s)
  assert.deepEqual(saved.frame().settings.macroMap, s.macroMap)
  const link = await m.shareURL(m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0), m.playSite)
  const restored = await m.readShare(new URL(link).hash)
  assert.deepEqual(m.restoreScene(restored, new m.CameraRig(), new m.Simulation()).settings, s)
})

test('fractional Glue detector and circuit homes stay reloadable when a master returns to zero', () => {
  const base = custom()
  const choices = Object.keys(base).filter(key => /Glue(Source|Model)$/.test(key) && m.canMap(key))
  assert.ok(choices.includes('audioGlueSource'))
  assert.ok(choices.includes('audioGlueModel'))
  for (const key of choices) {
    const saved = structuredClone(base)
    saved.macro1 = 50
    saved[key] = 3
    saved.macroMap[0].targets = [{ key, low: .5, high: 5, home: .5, at: 0, curve: 1 }]
    const imported = validateSettings(saved)
    const moved = applyPatch(imported, { macro1: 0 })
    assert.equal(moved[key], 1, key)
    const json = m.sceneJSON(moved, new m.CameraRig(), new m.Simulation(), 0)
    const reopened = m.restoreScene(json, new m.CameraRig(), new m.Simulation()).settings
    assert.equal(reopened[key], 1, key)
    assert.equal(applyPatch(reopened, { macro1: 100 })[key], 5, key)
  }
})

test('macro validation rejects recursion, repeated destinations, baked terrain and invalid ranges', () => {
  const s = custom()
  const wrong = (change) => {
    const copy = structuredClone(s)
    change(copy.macroMap)
    assert.throws(() => validateSettings(copy), /macro/)
  }
  for (const key of ['macro1', 'terrainSeed', 'basin', 'routes', 'toString', '__proto__', 'notASetting'])
    wrong((map) => {
      map[0].targets[0].key = key
    })
  for (const change of [{ high: 1000 }, { low: NaN }, { at: -1 }, { curve: 0 }, { home: Infinity }])
    wrong((map) => Object.assign(map[0].targets[0], change))
  wrong((map) => map[1].targets.push(map[0].targets[0]))
  wrong((map) => map.splice(7))
  wrong((map) => { map[0].section = 3 })
  wrong((map) => { map[0].section = 'x'.repeat(29) })
  wrong((map) => {
    map[0].label = ' '
  })
  wrong((map) => {
    map[3] = null
  })
  const bad = JSON.parse(m.packMacros(s))
  bad.positions[0] = 101
  assert.throws(() => m.unpackMacros(JSON.stringify(bad)))
  const old = { ...s }
  delete old.macroMap
  for (const key of macroKeys) delete old[key]
  const restored = validateSettings(old)
  assert.ok(macros(restored).length >= 8)
  assert.deepEqual(
    macroKeys.map((k) => restored[k]),
    Array(macroKeys.length).fill(50),
  )
})

test('feedback through two masters preserves live rate, physics time and fractional ticks across frames and files', () => {
  const scene = () => {
    const s = {
      ...preset(0),
      rateA: 1.01,
      rateB: 1.7,
      phaseA: 0,
      phaseB: 60,
      shapeA: 'Sine',
      shapeB: 'Triangle',
      depthA: 40,
      depthB: 31,
      chainDepth: 80,
      timeScale: 1,
    }
    const links = [
      ['flow', 'timeScale', 'rateB', 'depthB', 'audioTapeBLevel'],
      ['rateA', 'mist', 'phaseA'],
    ]
    s.macroMap = macroKeys.map((owner, i) => ({
      label: `Motion ${i + 1}`,
      targets: (links[i] ?? []).map((key) => m.makeTarget(s, owner, key, 0.15)),
    }))
    s.routes = { macro1: 1, macro2: 2, phaseB: 16, flow: 2 }
    return validateSettings(s)
  }
  const detector = { value: 0.35 }
  const frame = (base, sim) => m.liveSettings(base, sim, detector.value)
  const readout = (base, sim) => {
    const s = frame(base, sim)
    return [
      sim.time,
      sim.remainder,
      sim.signalTime,
      s.flow,
      s.audioTapeBLevel,
      s.timeScale,
      ...s.lfoClock.cycles,
      ...s.lfoClock.signals,
    ]
  }
  const compare = (a, b) => {
    for (const [i, x] of a.entries()) close(x, b[i])
  }
  let reference
  for (const fps of [24, 59, 144]) {
    const s = scene()
    const sim = new m.Simulation()
    const advance = (settings, clock) =>
      m.advanceLive(clock, 1 / fps, settings, frame(settings, clock), detector)
    for (let n = 0; n < fps + 1; n++) advance(s, sim)
    sim.paused = true
    const paused = readout(s, sim)
    assert.equal(advance(s, sim), 0)
    compare(readout(s, sim), paused)
    const file = m.sceneJSON(s, new m.CameraRig(), sim, 0)
    const next = new m.Simulation()
    const restored = m.restoreScene(file, new m.CameraRig(), next)
    compare(readout(restored.settings, next), paused)
    sim.paused = next.paused = false
    for (let n = 0; n < fps - 1; n++) {
      advance(s, sim)
      advance(restored.settings, next)
    }
    const final = readout(s, sim)
    close(sim.signalTime, 2)
    compare(readout(restored.settings, next), final)
    if (reference) compare(final, reference)
    reference = final
  }
  const base = { ...scene(), routes: { macro1: 16, macro2: 2 } }
  const time = 1 / 59
  const first = modulate(base, time, detector.value)
  const edited = m.retune(base, applyPatch(base, { macro8: 34 }), time, detector.value)
  const last = modulate(edited, time, detector.value)
  assert.deepEqual(last.lfoClock, first.lfoClock)
  assert.equal(last.flow, first.flow)
})

test('two edits of one preset keep separate assignments through swapped A/B links and revisited tour cues', async () => {
  const a = applyPatch(custom(), { macro1: 12.125 })
  const b = applyPatch(custom(), { macro1: 88.125 })
  b.macroMap = b.macroMap.map((slot, i) => (i ? slot : { label: 'Reprise', targets: slot.targets.slice(1) }))
  const mix = new m.Crossfader({ index: 0, settings: a }, 0)
  mix.seek(1)
  mix.edit(b)
  mix.swap()
  mix.seek(0.25)
  const json = m.sceneJSON(mix.frame().settings, new m.CameraRig(), new m.Simulation(), 0, mix.serialize())
  const file = await m.readShare(new URL(await m.shareURL(json, m.playSite)).hash)
  const loaded = m.Crossfader.restore(JSON.parse(file).crossfader)
  assert.deepEqual(loaded.slot('A').settings, b)
  assert.deepEqual(loaded.slot('B').settings, a)
  for (const mode of ['Soft morph', 'Cascade morph']) {
    loaded.mode = mode
    for (const position of [0, 0.49, 0.51, 1, 0.125]) {
      loaded.seek(position)
      const frame = loaded.frame().settings
      assert.deepEqual(frame.macroMap, (position < 0.5 ? b : a).macroMap)
      const recalled = applyPatch(frame, m.unpackMacros(m.packMacros(frame)))
      for (const slot of frame.macroMap)
        for (const { key } of slot.targets) assert.equal(recalled[key], frame[key])
      assert.equal(recalled.macro1, frame.macro1)
    }
  }
  const tour = {
    name: 'Recapitulation',
    loop: true,
    cues: [a, b].map((settings) => ({ ...m.cue(m.presets[0].name, 2, 'Soft morph'), settings })),
  }
  const read = await m.readTour(new URL(await m.tourURL(tour)).hash)
  const player = new m.TourPlayer(read)
  for (const expected of [a, b, a]) {
    assert.deepEqual(m.cueSettings(player.current, preset(0)), expected)
    player.advance()
  }
  assert.equal(preset(1, a).macroMap.length, 0)
  assert.equal(preset(0, b).macro1, 50)
})

test('invalid or incomplete banks cannot overwrite a live rack', () => {
  const s = custom()
  const text = m.packMacros(s)
  const choices = Object.keys(m.controls).filter(m.canMap)
  for (const alter of [
    (bank) => bank.map.splice(0),
    (bank) => (bank.map[0].targets = choices.slice(0, 17).map((key) => m.makeTarget(s, 'macro1', key))),
    (bank) => (bank.map[1].label = 'x'.repeat(m.macroLabelLimit + 1)),
    (bank) => bank.map[1].targets.push(bank.map[0].targets[0]),
    (bank) => (bank.map[0].targets[0].curve = 5.01),
    (bank) => (bank.map[0].targets[0].low = null),
    (bank) => (bank.map[0].targets[0].key = 'macro8'),
    (bank) => bank.positions.pop(),
    (bank) => (bank.positions[7] = '50'),
    (bank) => (bank.positions[7] = -1),
  ]) {
    const bank = JSON.parse(text)
    alter(bank)
    assert.throws(() => m.unpackMacros(JSON.stringify(bank)), /macro/)
  }
  assert.equal(m.packMacros(s), text)
})

test('named presets move only the rack, retain sections and survive sharing, storage and old links', async () => {
  let s = preset(0)
  assert.equal(m.readLibrary(undefined), m.emptyLibrary)
  assert.equal(m.readLibrary({ takes: [], amount: 0, spread: 42, locks: 255 }), m.emptyLibrary)
  const head = applyPatch(s, { macro1: 16, macro6: 81 })
  const count = macros(head).length
  const first = m.saveMacroPreset(head, count, 'Quiet')
  s = applyPatch(head, { macroLibrary: first, macro1: 75, macro8: 31 })
  const lib = m.saveMacroPreset(s, count, 'Foam')
  assert.equal(first.takes.length, 1)
  assert.equal(lib.takes.length, 2)
  const macroMap = [...s.macroMap]
  macroMap[0] = { ...macroMap[0], section: 'Water' }
  s = applyPatch(s, { macroLibrary: lib, macroMap })
  const recalled = m.macroPresetPatch(lib.takes[0].positions, count)
  assert.equal(recalled.macro8, 50)
  assert.equal(recalled.macro1, 16)
  assert.equal(applyPatch(s, recalled).macro8, 50)
  const saved = m.packMacros(s)
  assert.deepEqual(m.unpackMacros(saved).macroLibrary, lib)
  assert.equal(m.unpackMacros(saved).macroMap[0].section, 'Water')
  const legacy = m.readLibrary({ takes: [{ name: 'Old', positions: Array(8).fill(32) }],
    locks: 255, amount: 0, spread: 60 })
  const patch = m.macroPresetPatch(legacy.takes[0].positions, 12)
  assert.equal(Object.keys(patch).length, 8)
  assert.equal(patch.macro1, 32)
  assert.equal(patch.macro9, undefined)
  assert.equal(Object.keys(m.macroPresetPatch(Array(12).fill(1), 8)).length, 8)
  const overwrite = m.saveMacroPreset(s, count, ' QUIET ')
  assert.equal(overwrite.takes.length, 2)
  assert.equal(overwrite.takes[0].positions[0], 75)
  assert.equal(first.takes[0].positions[0], 16)
  const rig=new m.CameraRig()
  rig.frame(s)
  const sim=new m.Simulation()
  const json=m.sceneJSON(s,rig,sim,0)
  const link=await m.shareURL(json,'https://example.org/')
  assert.deepEqual(m.restoreScene(await m.readShare(new URL(link).hash),rig,sim).settings.macroLibrary,lib)
  const old=JSON.parse(json)
  delete old.settings.macroLibrary
  assert.deepEqual(m.restoreScene(JSON.stringify(old),rig,sim).settings.macroLibrary,m.emptyLibrary)
})

test('preset decoder rejects malformed, sparse, duplicate and oversized entries', () => {
  const item = { name: 'A', positions: Array(8).fill(0) }
  const bad = [false, null, true, {}, [], { takes: [item, { ...item, name: ' a ' }] },
    { takes: [{ ...item, name: '   ' }] }, { takes: [{ ...item, name: 'x'.repeat(29) }] },
    { takes: Array.from({ length: 17 }, (_, i) => ({ ...item, name: String(i) })) }]
  for (const positions of [[1], Array(8), Array(13).fill(50), ...[NaN, -1, 101, Infinity, '1'].map(v => Array(8).fill(v))])
    bad.push({ takes: [{ ...item, positions }] })
  for (const value of bad) assert.throws(() => m.readLibrary(value), /macro presets/)
})

test('sound-only masters leave the picture, muted sources, routes and transport untouched', () => {
  const counts = new Set()
  for (const [i, {name}] of m.presets.entries()) {
    const s = preset(i)
    const slots = macros(s)
    counts.add(slots.length)
    for (const [index, slot] of slots.entries()) {
      if (index < m.primaryMacroCount) continue
      assert.equal(slot.section, 'Music')
      const key = macroKeys[index]
      const destinations = new Set(slot.targets.map(t => t.key))
      for (const target of destinations) {
        assert.ok(target.startsWith('audio'), target)
        assert.equal(s.routes[target] ?? 0, 0)
        assert.ok(!['audioLevel', 'audioRoot', 'audioTempo'].includes(target))
      }
      const end = applyPatch(s, { [key]: 100 })
      for (const field of Object.keys(end)) {
        if (s[field] !== end[field] && !['macroMap', key].includes(field))
          assert.ok(destinations.has(field), name + ' ' + field)
      }
      const positions = m.macroPresets(s).map(p => p.positions[index])
      assert.equal(new Set(positions).size, 8)
      const heard = positions.map(p => slot.targets.map(t => m.targetValue(t, p)).join())
      assert.equal(new Set(heard).size, 8, name + ' ' + slot.label)
    }
  }
  assert.ok(counts.size >= 3)
})

test('selectable scale laws keep exact home and endpoints, including logarithmic zero crossings',()=>{
  const base={key:'wind',home:0,at:43,low:-2,high:4,curve:1}
  for(const scale of m.macroScales) {
    const target={...base,scale,steps:5}
    const sequence=Array.from({length:101},(_,i)=>m.targetValue(target,i))
    assert.deepEqual([sequence[0],sequence[43],sequence[100]],[-2,0,4])
    assert.ok(sequence.every((n,i)=>Number.isFinite(n)&&(!i||n>=sequence[i-1])))
    if(scale==='Stairs')assert.equal(new Set(sequence).size,11)
    const slots=macroKeys.map(key=>({label:key,targets:[]}))
    slots[0].targets.push(target)
    assert.deepEqual(m.readMacros(slots),slots)
    for(const bad of [{steps:0},{steps:2.1},{scale:'x'}]){
      const altered=structuredClone(slots)
      Object.assign(altered[0].targets[0],bad)
      assert.throws(()=>m.readMacros(altered),/scene macro/)
    }
  }
})
