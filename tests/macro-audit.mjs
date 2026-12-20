import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// Every one- and two-dial chord in both directions, then every corner of
// the full rack. Leave all the other dials exactly at the authored value.
function chords(keys) {
  const moves = []
  for (const [i, a] of keys.entries()) {
    for (const x of [0, 100]) {
      moves.push({ [a]: x })
      for (const b of keys.slice(i + 1)) {
        for (const y of [0, 100]) moves.push({ [a]: x, [b]: y })
      }
    }
  }
  for (let n = 0; n < 2 ** keys.length; n++)
    moves.push(Object.fromEntries(keys.map((key, i) => [key, n & (1 << i) ? 100 : 0])))
  return moves
}

function checkSubjects(s, keys) {
  // A valid slider can still have no effect if its source is absent.
  const requires = (key, enabled) => {
    if (keys.has(key)) assert.ok(enabled, `${key} has no source`)
  }
  requires('flow', s.flow)
  requires('boilRate', s.temperature > s.boilingPoint)
  requires('iceGlaze', s.freeze || s.iceHours)
  requires('syrupPull', ['Honey', 'Maple syrup', 'Molasses'].includes(s.liquid))
  requires('metalReflect', s.liquid === 'Liquid metal')
  requires('outfallFlow', s.outfallCount)
  requires('flame', s.fire)
  requires('barrelHeat', s.barrelCount)
  requires('flySpeed', s.fireflies)
  requires('wingbeat', s.birds)
  requires('swimDepth', s.fish || s.rays || s.jellies)
  requires('capGlow', s.fungi)
  requires('palmSway', s.palms)
  requires('vineReach', s.foliage && (s.vineDensity || s.vineDrop))
  requires('fogHeight', s.groundFog)
  requires('glitterSize', s.glitter)
  requires('rain', s.weather !== 'Clear')
  requires('boltColor', s.lightning)
  requires('boltWidth', s.boltType !== 'Sheet')
  requires('skipSpeed', s.autoSkip)
  requires('riverSpeed', s.riverEnabled)
  requires('orbRadius', s.orbCount)
  requires('orbGap', s.orbSatellites)
  requires('macroFocus', s.macroRatio)
  requires('planetPhase', s.planet)
  requires('moonPhase', s.moon)
  requires('shardSpeed', s.shardCount)
  requires('split', s.glitch)
  requires('filterMix', s.filter !== 'None')
  for (const lamp of ['key', 'fill', 'rim']) requires(`${lamp}Hue`, s[`${lamp}Power`])
}

function checkRange(m, s, out) {
  for (const key of [
    'flow', 'macroRatio', 'planet', 'moon', 'rain', 'flame', 'outfallFlow', 'liquidMix',
    'vapor', 'cityFog', 'pulse', 'amplitude', 'demoMix', 'shardPower', 'orbPulse', 'flight', 'wingbeat',
  ])
    if (s[key] > 0) assert.ok(out[key] > 0, key)
  if (s.temperature > s.boilingPoint) assert.ok(m.boiling(out).frequency > 0)
  if (s.riverEnabled && s.flow > 0) assert.ok(m.riverFlow(out) > 0)
  // In Channel 85 the walls turn into one flat grey band at two levels.
  if (s.look === '80s CGI' || s.look === 'SGI VRML') assert.ok(out.vrQuant >= Math.min(5, s.vrQuant))
  if (s.orbCount) {
    assert.ok(Number.isFinite(m.capillaryHz(out)))
    assert.ok(m.sphereOptics(out).ior > 1)
  }
  if (s.macroRatio) {
    const mm = m.focalLength(out)
    assert.ok(m.workingDistance(out, mm) > 0.07)
    for (const t of [0, 0.25, 0.75]) {
      const focus = m.focusPlane(out, mm, t / (out.pullRate || 1))
      assert.ok(focus > Math.max(0.07, mm / 1000))
    }
  }
  assert.ok(Number.isFinite(m.lensExposure(out)))
  assert.equal(out.audioLevel, s.audioLevel)
  assert.equal(out.boltRate, s.boltRate)
  // The renderer allocates a history buffer and a caustic map on demand.
  // Sweeping an LFO must never create and destroy them on each cycle.
  assert.equal(Boolean(out.shutter), Boolean(s.shutter))
  assert.equal(Boolean(out.rayFocus), Boolean(s.rayFocus))
}

function checkVoice(s, targets, slot) {
  const [voice] = targets
  if (slot === 7) {
    assert.deepEqual(targets.map((t) => t.key), ['audioCutoff', 'audioReverb'])
    return
  }
  const active = {
    audioFireRate: s.audioFlame || s.audioTimber || s.audioEmbers,
    audioMacawChance: s.birds && s.audioMacaw,
    audioSongPace: s.audioBirdsong,
    audioSynthSweep: s.audioSynth,
    audioChantWidth: s.audioChant,
    audioAccent: s.audioEuclid,
    audioBreaks: s.audioBeat,
    audioBellWidth: s.audioBells,
    audioVowel: s.audioChoir,
    audioDetune: s.audioPad,
    audioGrainSize: s.audioGrains,
    audioSwell: s.audioRoar || s.audioSpray || s.audioField || s.audioDrops,
  }
  assert.ok(active[voice.key], voice.key)
  for (const end of ['low', 'high']) assert.ok(targets.some((t) => t[end] !== t.home), voice.key)
}

export function macroAudit(m) {
  const { applyPatch, macros, macroKeys, preset, presets } = m
  const positions = (fn) => Object.fromEntries(macroKeys.map((key, i) => [key, fn(i)]))
  const rates = new Set([
    'whirlSpeed', 'rate', 'demoRate', 'pulseRate', 'veilSpeed', 'cloudSpeed',
    'checkerSpin', 'toastSpeed', 'saverRate', 'saverSpin', 'codeSpeed', 'diagramSpeed',
  ])

  test('each title selects its own arrangement, with active visual travel and two sound pairings', () => {
    assert.deepEqual(Object.keys(m.layouts).sort(), presets.map((p) => p.name).sort())
    const visualSets = new Set()
    const used = new Set()
    for (const [i, { name }] of presets.entries()) {
      const s = preset(i)
      const plan = m.factoryLayout(s)
      assert.equal(plan, m.layouts[name], name)
      const keys = new Set()
      const voiced = []
      for (const [slot, { label, targets }] of macros(s).entries()) {
        const id = plan[slot]
        used.add(id)
        assert.equal(label, m.gestures[id][0], name)
        const visual = targets.filter((t) => !t.key.startsWith('audio'))
        const audio = targets.filter((t) => t.key.startsWith('audio'))
        if (audio.length) {
          voiced.push(slot)
          checkVoice(s, audio, slot)
        }
        for (const end of ['low', 'high'])
          assert.ok(visual.filter((t) => t[end] !== t.home).length >= 2, `${name} · ${label} · ${end}`)
        // pathFor returns the general Simulation screen for an unknown key.
        for (const { key } of targets) {
          assert.ok(m.canMap(key), key)
          assert.notEqual(m.pathFor(key), 'Simulation', key)
        }
        for (const { key, low, home, high } of visual) {
          if (rates.has(key) && home) {
            assert.equal(Math.sign(low), Math.sign(home), key)
            assert.equal(Math.sign(high), Math.sign(home), key)
            assert.ok(Math.abs(low) < Math.abs(home) && Math.abs(home) < Math.abs(high), key)
          }
          keys.add(key)
        }
      }
      assert.equal(voiced.length, 2, name)
      assert.equal(voiced[1], 7, name)
      checkSubjects(s, keys)
      // Reordering or renaming the same set of assignments is insufficient.
      const signature = [...keys].sort().join()
      assert.ok(!visualSets.has(signature), name)
      visualSets.add(signature)
    }
    assert.deepEqual([...used].sort(), Object.keys(m.gestures).sort())
  })

  test('each factory fader has 128 distinct visual settings and responds on both sides of centre', () => {
    for (const [i, { name }] of presets.entries()) {
      for (const { label, targets } of macros(preset(i))) {
        const id = `${name} · ${label}`
        const visual = targets.filter((target) => !target.key.startsWith('audio'))
        const moving = (p) => visual.filter((t) => m.targetValue(t, p) !== t.home).length
        const states = new Set()
        for (let tick = 0; tick < 128; tick++) {
          const p = (100 * tick) / 127
          states.add(visual.map((t) => m.targetValue(t, p)).join())
        }
        // Distinct endpoints alone can conceal a staircase of frozen values
        // when the first control is a fold count, a pixel size or a hue.
        assert.equal(states.size, 128, id)
        for (const side of [-1, 1]) {
          assert.ok(moving(50 + side * 0.5) >= 1, id)
          assert.ok(moving(50 + side * 6) >= 2, id)
        }
      }
    }
  })

  test('every factory bank keeps the sources running through singles, pairs and all eight simultaneous stops', () => {
    const moves = chords(macroKeys)
    assert.equal(moves.length, 16 + 112 + 256)
    for (const [i, { name }] of presets.entries()) {
      const s = preset(i)
      const slots = macros(s)
      // Exercise the same editor as applyPatch. Reuse the larger settings
      // object and reset only the edited controls before the next chord.
      const out = { ...s }
      const targets = slots.flatMap((slot) => slot.targets)
      for (const move of moves) {
        for (const { key } of targets) out[key] = s[key]
        for (const key of macroKeys) out[key] = move[key] ?? 50
        m.editMasters(s, out, move)
        for (const [slot, { targets }] of slots.entries()) {
          const position = move[macroKeys[slot]]
          const end = position === undefined ? 'home' : position === 0 ? 'low' : 'high'
          for (const t of targets) assert.equal(out[t.key], t[end], name)
        }
        checkRange(m, s, out)
      }
    }
  })

  test('all eight masters accept bipolar LFO motion and a detector on every preset', () => {
    for (const [i, { name }] of presets.entries()) {
      const s = preset(i)
      // Replace any pre-existing child routes so we can check each output
      // exactly. The routing matrix also exercises their additive case.
      const base = m.retune(s, {
        ...s, routes: positions((n) => n % 2 ? 16 : 1),
        routeAmounts: {}, routeRanges: {}, shapeA: 'Square', rateA: 1, depthA: 50,
        phaseA: 0, syncA: false, envelopeA: false,
      }, 0)
      assert.deepEqual(base.macroMap, macros(s), name)
      for (const inverse of [false, true]) {
        const routed = inverse ? { ...base, routes: positions((n) => n % 2 ? 1 : 16) } : base
        for (const [time, input] of [[0.25, 0], [0.75, 0.5]]) {
          const frame = m.modulate(routed, time, input)
          for (const [n, key] of macroKeys.entries()) {
            const position = routed.routes[key] === 16 ? 50 + 100 * input : time < 0.5 ? 100 : 0
            assert.equal(frame[key], position, name)
            for (const t of routed.macroMap[n].targets)
              assert.equal(frame[t.key], m.targetValue(t, position), name)
          }
        }
      }
    }
  })

  test('every scene keeps hand-edited pivots through storage and A/B performance', () => {
    const moved = positions((i) => i % 2 ? 21.75 : 83.25)
    const live = presets.map((_, i) => applyPatch(preset(i), moved))
    for (const [i, { name }] of presets.entries()) {
      const a = live[i]
      const edits = Object.fromEntries(a.macroMap.map(({ targets }) => {
        const t = targets.find((t) => t.home !== a[t.key])
        return [t.key, t.home]
      }))
      const edited = applyPatch(a, edits)
      const away = applyPatch(edited, m.sceneMasters.defaults)
      const back = applyPatch(away, moved)
      assert.deepEqual(back.macroMap, edited.macroMap, name)
      const recall = m.unpackMacros(m.packMacros(back))
      for (const [key, value] of Object.entries(edits)) {
        assert.equal(back[key], value, name)
        assert.equal(recall[key], value, name)
      }
      const j = (i + 1) % live.length
      const mix = new m.Crossfader({ index: i, settings: edited }, j)
      mix.seek(1)
      mix.edit(live[j])
      mix.swap()
      for (const mode of ['Soft morph', 'Cascade morph']) {
        mix.mode = mode
        for (const position of [0.32, 0.68]) {
          mix.seek(position)
          const frame = mix.frame().settings
          assert.equal(frame.macroMap, position < 0.5 ? live[j].macroMap : edited.macroMap, name)
        }
      }
    }
  })

  test('a 1.2.0 Motor Oil Mirage bank keeps its curves, manual pivots and original assignments on a new scene', async () => {
    const file = new URL('./fixtures/macro-v120.json', import.meta.url)
    const bank = JSON.parse(readFileSync(file, 'utf8'))
    const i = m.presetIndex('Motor Oil Mirage')
    const stock = preset(i)
    const legacy = applyPatch(stock, m.unpackMacros(JSON.stringify(bank)))
    assert.equal(macros(stock)[0].label, 'Oil slick')
    assert.equal(macros(legacy)[2].label, 'Petrol blue')
    assert.equal(legacy.flow, 12.75)
    assert.equal(legacy.slickCurl, 1.18)
    assert.deepEqual(JSON.parse(m.packMacros(legacy)), bank)
    const json = m.sceneJSON(legacy, new m.CameraRig(), new m.Simulation(), i)
    const hash = new URL(await m.shareURL(json, m.playSite)).hash
    const { settings } = m.restoreScene(await m.readShare(hash), new m.CameraRig(), new m.Simulation())
    assert.deepEqual(settings, legacy)
    const home = applyPatch(applyPatch(settings, { macro1: 100 }), { macro1: 68.5 })
    assert.equal(home.flow, 12.75)
    const fromLink = await m.readShare(new URL(m.presetURL(i)).hash)
    const fresh = m.restoreScene(fromLink, new m.CameraRig(), new m.Simulation())
    assert.deepEqual(macros(fresh.settings), macros(stock))
  })

  test('changing the subject or shuffling a scene still yields eight independently editable masters', () => {
    const stock = preset(0)
    for (const patch of [{ flow: 0 }, { orbCount: 1 }, { macroRatio: 0.09 }, { fire: true }, { birds: 5 }]) {
      const s = applyPatch(stock, patch)
      assert.equal(m.factoryLayout(s), undefined)
      const slots = macros(s)
      assert.equal(slots.length, 8)
      checkSubjects(s, new Set(slots.flatMap(({ targets }) => targets.map((t) => t.key))))
      assert.deepEqual(m.readMacros(slots), slots)
    }
    for (const recipe of Object.keys(m.recipes)) {
      const { settings: s } = m.randomScene(stock, { ...m.shuffleDefaults, recipe, seed: recipe })
      const slots = macros(s)
      assert.equal(new Set(slots.map((slot) => slot.label)).size, 8, recipe)
      assert.deepEqual(m.readMacros(slots), slots, recipe)
    }
  })
}
