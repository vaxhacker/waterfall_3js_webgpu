import assert from 'node:assert/strict'
import { test } from 'node:test'

const near = (a, b, key = 'value') => assert.ok(Math.abs(a - b) < 1e-8, `${key}: ${a} vs ${b}`)

// Use the same bundled settings, simulation, share codec and UI catalog as
// macros.test.mjs. A rack holds at most 12 × 16 distinct destinations.
export function macroMatrix(m) {
  const { macroKeys, controls, maxMacroTargets, applyPatch, preset, makeTarget, modulate } = m
  const keys = Object.keys(controls).filter(m.availableTarget)
  const positions = (value) => Object.fromEntries(macroKeys.map((key) => [key, value]))
  const fullBank = (s, first = 0) =>
    macroKeys.map((owner, i) => {
      const start = first + i * maxMacroTargets
      return {
        label: `Controller ${i + 1}`,
        targets: keys.slice(start, start + maxMacroTargets).map((key, j) => {
          const [, min, max] = controls[key]
          const [low, high] = j % 2 ? [max, min] : [min, max]
          return { ...makeTarget(s, owner, key), low, high, curve: [0.1, 1, 5][j % 3] }
        }),
      }
    })

  test('every assignable slider is reachable and distinguishable in the eight-result picker', () => {
    const paths = new Set()
    for (const key of Object.keys(m.defaults)) {
      const eligible = typeof m.defaults[key] === 'number' && m.assignable(key) && !m.isMacro(key) && !m.legacyControlKey(key)
      assert.equal(m.availableTarget(key), eligible, key)
      if (m.legacyControlKey(key)) assert.ok(!m.searchSettings(key).includes(key))
      if (!eligible) continue
      const label = m.sliderLabel(key)
      const identity = `${m.pathFor(key)} › ${label}`
      assert.ok(!paths.has(identity), identity)
      paths.add(identity)
      assert.ok(m.searchSettings(label).filter(m.availableTarget).slice(0, 8).includes(key), identity)
    }
    const s = preset(0)
    s.macroMap = fullBank(s)
    s.macroMap[0].label = s.macroMap[7].label = 'Météor showers'
    assert.deepEqual(m.searchSettings('meteor showers', s), ['macro1', 'macro8'])
    assert.deepEqual(m.searchSettings('macro 8 showers', s), ['macro8'])
    assert.ok(m.searchSettings('Macro 1', s).includes('macro1'))
    assert.deepEqual(m.searchSettings('meteor showers', preset(1)), [])
  })

  test('full banks cover every slider, including reversed, curved, whole-number and log controls', async () => {
    // Keep the expected scale independent of the implementation under test.
    const logBands = /^audioFx\w+(?:Warm(?:Low|High)|Rip[ABC]|Mist(?:Early|Late))Hz$/
    const logDials = new Set([
      'viscosity', 'magmaViscosity', 'gasPressure', 'skinDepth', 'orreryYear', 'orreryMoonPeriod', 'orreryPlanetPeriod',
      'audioNoiseMachineTone', 'audioNoiseMachineARate', 'audioNoiseMachineBRate',
      'frontDistance', 'audioConverterWideHz', 'audioWf2080Attack', 'audioWf2080Release', 'audioWf2080Speed',
    ])
    const logInsert = /^audioFx\w+(?:ConverterWideHz|VentHz[AB]|Gate(?:Attack|Hold|Release))$/
    // The three crossovers, final filter, four gate pairs and four
    // feedback pitches follow octaves on each of the 33 strips.
    const towScales = /^audioFx\w+Tow(?:Low|Mid|High|Cut|[1-4](?:Attack|Release|Pitch))$/
    const capacity = macroKeys.length * maxMacroTargets
    for (let start = 0; start < keys.length; start += capacity) {
      const s = preset(0)
      s.macroMap = fullBank(s, start)
      const limits = s.macroMap.flatMap((slot) => slot.targets)
      assert.equal(limits.length, Math.min(keys.length - start, capacity))
      for (const p of [0, 12.5, 50, 96.875, 100]) {
        const next = applyPatch(s, positions(p))
        for (const { key, low, high, home, curve } of limits) {
          const [, min, max, step] = controls[key]
          const end = p < 50 ? low : high
          const amount = (Math.abs(p - 50) / 50) ** curve
          const expected = logDials.has(key) || logInsert.test(key) || logBands.test(key) || towScales.test(key)
            ? Math.exp(Math.log(home) * (1 - amount) + Math.log(end) * amount)
            : home * (1 - amount) + end * amount
          assert.ok(next[key] >= min && next[key] <= max, key)
          if (step === 1) assert.equal(next[key], Math.round(expected), key)
          else if (p === 0 || p === 100) assert.equal(next[key], end, key)
          else near(next[key], expected, key)
        }
        const recalled = applyPatch(s, m.unpackMacros(m.packMacros(next)))
        assert.deepEqual(recalled, next)
        assert.deepEqual(m.validateSettings(next), next)
        if (!start && p === 12.5) {
          const json = m.sceneJSON(next, new m.CameraRig(), new m.Simulation(), 0)
          const hash = new URL(await m.shareURL(json, m.playSite)).hash
          const file = await m.readShare(hash)
          assert.deepEqual(m.restoreScene(file, new m.CameraRig(), new m.Simulation()).settings, next)
        }
      }
    }
  })

  test('repeated controller sweeps are drift-free and direct edits re-anchor at either stop', () => {
    const original = preset(0)
    const slots = m.macros(original)
    let live = original
    for (let n = 0; n < 512; n++) {
      const patch = Object.fromEntries(
        macroKeys.map((key, i) => [key, (((n * 29 + i * 17) % 128) * 100) / 127]),
      )
      live = applyPatch(live, patch)
      for (const [i, owner] of macroKeys.slice(0, slots.length).entries())
        for (const t of slots[i].targets) assert.equal(live[t.key], m.targetValue(t, patch[owner]), t.key)
    }
    assert.deepEqual(applyPatch(live, positions(50)), { ...original, macroMap: slots })
    for (const at of [0, 12.125, 100]) {
      const current = applyPatch(original, { macro1: at })
      const precise = current.flow + (current.flow === controls.flow[2] ? -1 : 1) * 1e-12
      const edited = applyPatch(current, { flow: precise })
      const opposite = applyPatch(edited, { macro1: at === 100 ? 0 : 100 })
      assert.equal(applyPatch(opposite, { macro1: at }).flow, precise)
      assert.equal(m.unpackMacros(m.packMacros(edited)).flow, precise)
      const assigned = makeTarget(current, 'macro1', 'viscosity')
      assert.equal(m.targetValue(assigned, at), current.viscosity)
    }
    const direct = applyPatch(original, { macro1: 75, flow: 6.125 })
    assert.equal(direct.flow, 6.125)
    assert.equal(direct.lip, applyPatch(original, { macro1: 75 }).lip)
    assert.equal(applyPatch(applyPatch(direct, { macro1: 0 }), { macro1: 75 }).flow, 6.125)
    assert.equal(original.macroMap.length, 0)
  })

  test('all master slots mix four oscillator sources with sidechain, negative amounts and absolute ranges', () => {
    const s = preset(0)
    for (const channel of m.channels) {
      s[`shape${channel}`] = 'Square'
      s[`depth${channel}`] = 25
      s[`phase${channel}`] = 0
    }
    const amounts = { 1: 0.1, 2: -0.2, 4: 0.3, 8: 0.4, 16: -0.25 }
    s.routes = positions(31)
    s.routeAmounts = Object.fromEntries(macroKeys.map((key) => [key, amounts]))
    const base = m.retune(preset(0), s, 0)
    assert.equal(base.macroMap.length, m.macros(s).length)
    const frame = modulate(base, 0, 0.4)
    for (const [i, key] of macroKeys.entries()) {
      near(frame[key], 55)
      for (const t of base.macroMap[i]?.targets ?? []) near(frame[t.key], m.targetValue(t, 55))
    }
    const range = { min: 20, max: 80, scale: 1, curve: 2 }
    const routed = {
      ...base,
      routes: { macro1: 16, flow: 1 },
      routeAmounts: { macro1: { 16: -1 }, flow: { 1: 0.5 } },
      routeRanges: { macro1: { 16: range }, flow: { 1: { ...range, min: 0, max: 24, curve: 1 } } },
    }
    const mixed = modulate(routed, 0, 0.5)
    near(mixed.macro1, 35)
    near(mixed.flow, (m.targetValue(base.macroMap[0].targets[0], 35) + 15) / 2)
    const inverted = modulate(routed, 0, -0.2)
    near(inverted.macro1, 22.4)
  })

  test('moving macros keep vine geometry and routed audio available even when the child reads zero', () => {
    const s = { ...preset(0), vineDensity: 0, vineDrop: 0, audioTapeBLevel: -60, routes: {} }
    s.macroMap = m.macros(s).map(({ label }) => ({ label, targets: [] }))
    for (const key of ['vineDensity', 'vineDrop']) {
      s.macroMap[7].targets = [makeTarget(s, 'macro8', key), makeTarget(s, 'macro8', 'audioTapeBLevel')]
      assert.equal(m.hasVines(s), false)
      const routed = { ...s, routes: { macro8: 16 } }
      assert.ok(m.hasVines(routed))
      assert.ok(m.hasMacroRoute(routed, (k) => k === 'audioTapeBLevel', 16))
      assert.ok(!m.hasMacroRoute(routed, (k) => k === 'audioTapeBLevel', 1))
      assert.equal(modulate(routed, 0, 0)[key], 0)
      assert.ok(modulate(routed, 0, 0.5)[key] > 0)
    }
  })
}
