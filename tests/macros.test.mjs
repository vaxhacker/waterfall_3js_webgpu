import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { macroMatrix } from './macro-matrix.mjs'
import { macroAudit } from './macro-audit.mjs'
import { variationChecks } from './macro-variations.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'settings',
      'macros',
      'macro-dials',
      'material-edits',
      'macro-recipes',
      'macro-library',
      'macro-gestures',
      'macro-layouts',
      'macro-players',
      'macro-backing',
      'designer',
      'macro-variations',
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
      .map((name) => 'export * from "./src/sim/' + name + '"')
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

macroMatrix(m)
macroAudit(m)
variationChecks(m)

test('every scene has eight named, distinct masters with two-sided travel and an exact neutral position', () => {
  const styles = new Set()
  m.presets.forEach(({ name }, i) => {
    const s = preset(i)
    const slots = macros(s)
    assert.equal(slots.length, 8, name)
    assert.equal(new Set(slots.map((slot) => slot.label)).size, 8, name)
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
  wrong((map) => map.pop())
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
  assert.equal(macros(restored).length, 8)
  assert.deepEqual(
    macroKeys.map((k) => restored[k]),
    Array(8).fill(50),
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

test('personal variation edits, partial recall, locks and bank memory survive JSON and URLs', async () => {
  let s=preset(0)
  assert.equal(m.readLibrary(undefined),m.emptyLibrary)
  // A/B and tour overrides compare serialized settings to keep empty banks out of links.
  assert.equal(JSON.stringify(m.readLibrary(m.emptyLibrary)), JSON.stringify(m.emptyLibrary))
  const head=applyPatch(s,{macro1:16,macro6:81})
  const first=m.captureTake(head,'Quiet')
  s=applyPatch(head,{macroLibrary:first,macro1:75,macro8:31})
  const second=m.captureTake(s,'Foam')
  assert.equal(first.takes.length,1)
  assert.equal(second.takes.length,2)
  const swap=m.editTake(second,0,'later')
  assert.deepEqual(swap.takes.map(t=>t.name),['Foam','Quiet'])
  assert.deepEqual(m.editTake(swap,1,'earlier'),second)
  const renamed=m.editTake(second,0,'rename','Hush')
  assert.equal(renamed.takes[0].name,'Hush')
  assert.deepEqual(m.editTake(renamed,0,'delete').takes,[second.takes[1]])
  const lib={...renamed,locks:2**7,amount:50}
  s=applyPatch(s,{macroLibrary:lib})
  const recalled=m.variationPatch(s,lib.takes[0].positions)
  assert.equal(Object.hasOwn(recalled,'macro8'),false)
  assert.equal(recalled.macro1,45.5)
  assert.equal(applyPatch(s,recalled).macro8,31)
  const saved=m.packMacros(s)
  assert.deepEqual(m.unpackMacros(saved).macroLibrary,lib)
  const rig=new m.CameraRig()
  rig.frame(s)
  const sim=new m.Simulation()
  const json=m.sceneJSON(s,rig,sim,0)
  const link=await m.shareURL(json,'https://example.org/')
  assert.deepEqual(m.restoreScene(await m.readShare(new URL(link).hash),rig,sim).settings.macroLibrary,lib)
  const old=JSON.parse(json)
  delete old.settings.macroLibrary
  assert.deepEqual(m.restoreScene(JSON.stringify(old),rig,sim).settings.macroLibrary,m.emptyLibrary)
  const overwrite=m.captureTake(head,'Hush',0)
  assert.equal(overwrite.takes[0].positions[0],16)
  assert.throws(()=>m.captureTake(s,'  hush '),/macro variations/)
})

test('variation decoder rejects damaged or oversized banks and never wraps the lock mask',()=>{
  const t={name:'a',positions:Array(8).fill(0)}
  for(const wrong of [false,null,true,{},[],{locks:256},{amount:101},{spread:-1},{takes:[{...t,positions:[1]}]},
      {takes:[t,{...t,name:' A '}]},{takes:[{...t,name:' '} ]},{takes:[{...t,name:'x'.repeat(29)}]},
      {takes:[{...t,positions:[NaN,1,1,1,1,1,1,1]}]}, {takes:[{...t,positions:Array(8).fill(101)}]},
      {takes:Array.from({length:17},(_,i)=>({...t,name:String(i)}))}]) {
    const input=wrong===null||typeof wrong!=='object'||Array.isArray(wrong)||!Object.keys(wrong).length?wrong:{...m.emptyLibrary,...wrong}
    assert.throws(()=>m.readLibrary(input),/macro variations/)
  }
})

test('musical randomization protects locks and rests, stays inside the requested range and makes a lead move',()=>{
  const s=preset(0)
  for(const locks of [0,1,13,129,190,254,255]) {
    for(const spread of [0,3,37,100]){
      const base={...s,macroLibrary:{...m.emptyLibrary,locks,spread}}
      const patch=m.improvise(base,()=>.18)
      assert.deepEqual(patch,m.improvise(base,()=>.18))
      const free=macroKeys.filter((_,i)=>!(locks&(1<<i))).length
      assert.equal(Object.keys(patch).length,!spread?0:free-Number(free>=3))
      for(const [key,n] of Object.entries(patch)){
        assert.ok(Math.abs(n-base[key])<=spread+.05)
        assert.equal(locks&(1<<macroKeys.indexOf(key)),0)
        assert.ok(n>=0&&n<=100)
      }
    }
  }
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
