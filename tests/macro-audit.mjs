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
  requires('dyeWidth',s.dyeEnabled && s.riverEnabled && s.dyeDose && s.dyeFeed !== 'Manual' && !s.dyeHold)
  requires('patternRelief',s.patternMix)
  requires('patternHue',s.patternMix)
  requires('toneSlope',s.toneMix && !s.gradeBypass && s.gradeMix)
  requires('branchThirst',s.branchCover && s.foliage)
  requires('growStart',s.growSeconds)
  requires('paletteSpeedA', s.paletteIndexed && s.paletteAmount && s.paletteEndA!==s.paletteStartA)
  requires('paletteSteps', s.paletteIndexed && s.paletteAmount)
  requires('syrupTransmission', s.liquid === 'Maple syrup')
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
  requires('resortPower', s.resortEnabled)
  requires('resortAccent', s.resortEnabled)
  requires('magmaFlame', s.liquid === 'Magma' && s.magmaFire)
  requires('magmaFracture', s.liquid === 'Magma')
  requires('diveHeight', s.diveEnabled)
  requires('lilyDiameter', s.lilyPads)
  requires('lilySize', s.lilyBlooms)
  requires('pondSpread', s.lilyPads)
  requires('poppyStage', s.poppies)
  requires('poppySway', s.poppies)
  requires('poppyGlow', s.poppies)
  requires('icicles', s.freeze || s.iceHours)
  requires('rootSpread', s.mangroves)
  requires('rockSpray', s.rocks)
  requires('poppyCuts', s.poppies)
  for (const lamp of ['key', 'fill', 'rim']) requires(`${lamp}Hue`, s[`${lamp}Power`])
}

function positiveControls(s) {
  return [
    'flow', 'macroRatio', 'planet', 'moon', 'rain', 'flame', 'outfallFlow', 'liquidMix',
    'vapor', 'cityFog', 'pulse', 'amplitude', 'demoMix', 'shardPower', 'orbPulse', 'flight', 'wingbeat',
  ].filter(key => s[key] > 0)
}

function checkRange(m, s, out, positive) {
  for (const key of positive) assert.ok(out[key] > 0, key)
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

// Check each destination independently of the rack's selection code. A
// sounding first assignment can hide a second link to an idle instrument.
function voiceControls(s) {
  const synth = s.audioSynth || (s.routes.audioSynth & 16)
  const tape = s.audioSynth && s.audioMixSynthTapeA > -60
  const hammer = s.audioHammer
  const parts = [
    [s.audioRoar || s.audioSpray || s.audioDrops, 'Swell Cycle'],
    [s.audioTapeBLevel > -60 && s.audioReturnReverbBypass < 0.5, 'Width Damping Diffusion Early'],
    [s.audioDrops, 'Drops'],
    [s.audioSpray && s.audioRoar, 'Roar Spray'],
    [s.audioFlame || s.audioTimber || s.audioEmbers, 'FireRate FireWidth'],
    [s.audioMacaw, 'MacawChance'],
    [s.audioCalls, 'CallGap'],
    [s.audioBirdsong, 'SongPace SongWidth SongReply SongGap SongPitch NatureDistance'],
    [s.audioCrickets, 'CricketRate CricketSpan CricketWidth'],
    [s.audioGrains, 'GrainSize Spread Pitch Reverse Playhead Resonance GrainQ GrainRise'],
    [s.audioGrains && s.audioGrainBurst < 100, 'Density'],
    [s.audioChoir, 'Vowel ChoirDrift'],
    [s.audioPad, 'Detune Drift'],
    [s.audioChant, 'ChantWidth ChantVibrato ChantMouth ChantMotion ChantBreath'],
    [hammer, 'Hammer'],
    [hammer || s.audioBells, 'BellWidth'],
    [s.audioBeat || s.audioEuclid || s.audioBells, 'Swing'],
    [s.audioBeat, 'Breaks BreakGhost BreakDecay'],
    [s.audioEuclid, 'Accent PanMotion Humanize RhythmDecay'],
    [synth, 'SynthSweep SynthLength SynthFM SynthPeak SynthWidth SynthWow'],
    [tape, 'TapeAWow TapeAWarble MixSynthTapeA'],
    [s.audioSteel, 'SteelMallet SteelRing'],
    [s.audioPanFord, 'PanFordHarmonics PanFordLength PanFordPulse PanFordRate'],
    [s.audioWf2080, 'Wf2080Bright Wf2080Sweep Wf2080Drift Wf2080Bloom'],
    [s.audioBrin, 'BrinLight BrinDrift'],
  ]
  return new Set(parts.flatMap(([active, names]) => active ? names.split(' ').map((k) => 'audio' + k) : []))
}

export function macroAudit(m) {
  /** How many players this scene can use without two of them sharing a control. */
  function separateParts(s) {
    const taken = new Set()
    let parts = 0
    for (const [gate, ...links] of Object.values(m.players)) {
      if (!gate(s) || links.some(([key]) => taken.has(key))) continue
      for (const [key] of links) taken.add(key)
      parts++
    }
    return parts
  }
  const { applyPatch, copyValues, macros, macroKeys, preset, presets, presetView } = m
  const positions = (fn) => Object.fromEntries(macroKeys.map((key, i) => [key, fn(i)]))
  const rates = new Set([
    'whirlSpeed', 'rate', 'demoRate', 'pulseRate', 'veilSpeed', 'cloudSpeed',
    'checkerSpin', 'toastSpeed', 'saverRate', 'saverSpin', 'codeSpeed', 'diagramSpeed',
  ])

  test('each title selects its own arrangement, with active visual travel and coordinated sound pairings', () => {
    // Also those that were taken out, for their edited copies.
    assert.deepEqual(Object.keys(m.layouts).sort(), [...new Set([...presets.map((p) => p.name), ...Object.keys(m.formerSettings)])].sort())
    const visualSets = new Set()
    const used = new Set()
    const players = new Set()
    const patterns = new Set()
    for (const [i, { name }] of presets.entries()) {
      const s = presetView(i)
      const plan = m.factoryLayout(s)
      assert.equal(plan, m.layouts[name], name)
      const keys = new Set()
      const active = voiceControls(s)
      const { parts, backing } = m.arrangement(plan)
      patterns.add(backing)
      const voiced = []
      for (const [slot, { label, targets }] of macros(s).entries()) {
        const id = plan[slot]
        if (slot >= m.primaryMacroCount) {
          for (const { key } of targets) {
            assert.ok(active.has(key), name + ' ' + label + ' ' + key)
            assert.ok(m.canMap(key), key)
          }
          if (targets.some(t => t.key === 'audioNatureDistance')) players.add('canopy')
          if (targets.some(t => t.key === 'audioSpray')) players.add('balance')
          continue
        }
        used.add(id)
        assert.equal(label, m.gestures[id][0], name)
        const visual = targets.filter((t) => !t.key.startsWith('audio'))
        const audio = targets.filter((t) => t.key.startsWith('audio'))
        if (slot === 7) {
          assert.deepEqual(audio.map((t) => t.key), ['audioToneMasterHigh', 'audioTapeBLevel'], name)
        } else if (parts[id]) {
          const player = parts[id]
          players.add(player)
          voiced.push(id)
          assert.deepEqual(audio.map((t) => t.key), m.players[player].slice(1).map(([key]) => key), name)
          for (const t of audio) assert.ok(active.has(t.key), `${name} · ${label} · ${t.key}`)
          for (const end of ['low', 'high'])
            assert.ok(audio.some((t) => t[end] !== t.home), `${name} · ${label} · ${end}`)
        } else assert.equal(audio.length, 0, name)
        for (const end of ['low', 'high'])
          assert.ok(visual.filter((t) => t[end] !== t.home).length >= 2, `${name} · ${label} · ${end}`)
        // pathFor returns just Explorer for an unknown key.
        for (const { key } of targets) {
          assert.ok(m.canMap(key), key)
          assert.notEqual(m.pathFor(key), 'Explorer', key)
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
      // Three faders play the sound, or every separate part of a scene that
      // has fewer. A fader for a source at zero would do nothing.
      assert.ok(voiced.length >= Math.min(3, separateParts(s)), name)
      assert.deepEqual(voiced.sort(), Object.keys(parts).sort(), name)
      checkSubjects(s, keys)
      // Reordering or renaming the same set of assignments is insufficient.
      const signature = [...keys].sort().join()
      assert.ok(!visualSets.has(signature), name)
      visualSets.add(signature)
    }
    // Only people's own scenes and their saved banks still have these. Name them
    // here, so that no other gesture can lose its last scene unnoticed.
    const palette = { ...m.defaults, ...m.formerSettings['Palette Thief'] }
    assert.equal(macros(palette)[4].label, 'Blue glass')
    const storm = { ...m.defaults, ...m.formerSettings.Thunderhead }
    assert.equal(macros(storm)[0].label, 'Sheet light')
    const diner = { ...m.defaults, ...m.formerSettings['The Diner at Light Speed'] }
    const rose = { ...m.defaults, ...m.formerSettings['Last Screen before Sleep'] }
    assert.equal(macros(diner)[0].label, 'Hoop tunnel')
    assert.equal(macros(rose)[3].label, 'Hoop tunnel')
    const saved = ['edgespin', 'heavydrops', 'iceblue', 'iris', 'lancets', 'sheet', 'silverdust', 'stretchorb', 'tunnel']
    for (const id of saved) {
      const links = m.gestures[id].slice(1)
      assert.ok(links.length >= 2, id)
      for (const [key, travel] of links) {
        assert.ok(travel && m.canMap(key), key)
        assert.notEqual(m.pathFor(key), 'Explorer', key)
      }
    }
    assert.deepEqual([...used, ...saved].sort(), Object.keys(m.gestures).sort())
    assert.deepEqual([...players].sort(), Object.keys(m.players).sort())
    assert.deepEqual([...patterns].sort(), Object.keys(m.backing).filter((k) => k !== 'custom').sort())
  })

  test('opening ribbon gaps changes the rendered profile and never acts on a single stream', () => {
    for (const [i, { name }] of presets.entries()) {
      const base = presetView(i)
      for (const { targets } of macros(base)) {
        if (!targets.some(({ key }) => key === 'fallGap')) continue
        const profile = (end) => {
          const s = Object.create(base)
          for (const t of targets) s[t.key] = t[end]
          return m.designerUniforms(s)
        }
        const left = profile('low')
        const right = profile('high')
        assert.ok(right[0] > 0 && right[4] >= 2 && right[5] > left[5], name)
      }
    }
  })

  test('each factory fader has 128 distinct visual settings and responds on both sides of centre', () => {
    for (const [i, { name }] of presets.entries()) {
      for (const { label, targets } of macros(presetView(i)).slice(0, m.primaryMacroCount)) {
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

  test('every factory bank keeps the sources running through singles, pairs and all simultaneous stops', () => {
    const cases = new Map()
    for (let i = 8; i <= macroKeys.length; i++) {
      const moves = chords(macroKeys.slice(0, i))
      assert.equal(moves.length, 2 * i * i + 2 ** i)
      // The chord determines the dial positions and expected endpoints
      // independently of the scene. Keep the editor's sparse patch intact.
      cases.set(i, moves.map(move => ({
        move,
        values: macroKeys.map(key => move[key] ?? 50),
        ends: macroKeys.map(key => move[key] === undefined ? 'home' : move[key] === 0 ? 'low' : 'high'),
      })))
    }
    for (const [i, { name }] of presets.entries()) {
      const s = preset(i)
      const slots = macros(s)
      // Exercise the same editor as applyPatch. Reuse the larger settings
      // object and reset only the edited controls before the next chord.
      const out = copyValues(s)
      const targets = slots.flatMap((slot) => slot.targets)
      const positive = positiveControls(s)
      for (const { move, values, ends } of cases.get(slots.length)) {
        for (const { key } of targets) out[key] = s[key]
        for (let k = 0; k < macroKeys.length; k++) out[macroKeys[k]] = values[k]
        m.editMasters(s, out, move)
        for (let slot = 0; slot < slots.length; slot++) {
          const end = ends[slot]
          for (const t of slots[slot].targets) assert.equal(out[t.key], t[end], name)
        }
        checkRange(m, s, out, positive)
      }
    }
  })

  test('all active masters accept bipolar LFO motion and a detector on every preset', () => {
    // Copy the complete scene using the known setting names. Each variant
    // keeps its own control state without enumerating thousands of keys.
    const withControls = (s, patch) => Object.assign(copyValues(s), patch)
    for (const [i, { name }] of presets.entries()) {
      const s = preset(i)
      // Replace any pre-existing child routes so we can check each output
      // exactly. The routing matrix also exercises their additive case.
      // withControls already made the private copy retuneEdit needs.
      const base = m.retuneEdit(s, withControls(s, {
        // Attach the macros before isolating the test signals. Some
        // instruments are only audible via their existing detector routes.
        routes: { ...s.routes, ...positions((n) => n % 2 ? 16 : 1) },
        routeAmounts: {}, routeRanges: {}, shapeA: 'Square', rateA: 1, depthA: 50,
        phaseA: 0, syncA: false, envelopeA: false,
      }), 0)
      assert.deepEqual(base.macroMap, macros(s), name)
      for (const inverse of [false, true]) {
        const routed = withControls(base, { routes: positions((n) => (n % 2 === 1) !== inverse ? 16 : 1) })
        for (const [time, input] of [[0.25, 0], [0.75, 0.5]]) {
          const frame = m.modulate(routed, time, input)
          // A slide is built for a fixed lip. Its fader still has that assignment
          // for manual edits, and it moves again as soon as the water falls free.
          const free = m.slides(routed) ? m.modulate(withControls(routed, { slideRun: 0 }), time, input) : null
          for (const [n, key] of macroKeys.slice(0, base.macroMap.length).entries()) {
            const position = routed.routes[key] === 16 ? 50 + 100 * input : time < 0.5 ? 100 : 0
            assert.equal(frame[key], position, name)
            for (const t of routed.macroMap[n].targets) {
              const expected = m.targetValue(t, position)
              assert.equal(frame[t.key], free && t.key === 'lip' ? routed.lip : expected, name + ' · ' + t.key)
              if (free) assert.equal(free[t.key], expected, name + ' · free fall · ' + t.key)
            }
          }
        }
      }
    }
  })

  test('every scene keeps hand-edited pivots through storage and A/B performance', () => {
    const moved = positions((i) => i % 2 ? 21.75 : 83.25)
    // Keep only the current pair and the first bank for the wraparound.
    const first = applyPatch(preset(0), moved)
    let a = first
    for (const [i, { name }] of presets.entries()) {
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
      const j = (i + 1) % presets.length
      const b = j === 0 ? first : applyPatch(preset(j), moved)
      const mix = new m.Crossfader({ index: i, settings: edited }, j)
      mix.seek(1)
      mix.edit(b)
      mix.swap()
      for (const mode of ['Soft morph', 'Cascade morph']) {
        mix.mode = mode
        for (const position of [0.32, 0.68]) {
          mix.seek(position)
          const frame = mix.frame().settings
          assert.equal(frame.macroMap, position < 0.5 ? b.macroMap : edited.macroMap, name)
        }
      }
      a = b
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
    assert.deepEqual(JSON.parse(m.packMacros(legacy)), { ...bank, look: null })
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

  test('changing the subject or shuffling a scene keeps independently editable masters', () => {
    const stock = preset(0)
    for (const patch of [{ flow: 0 }, { orbCount: 1 }, { macroRatio: 0.09 }, { fire: true }, { birds: 5 }]) {
      const s = applyPatch(stock, patch)
      assert.equal(m.factoryLayout(s), undefined)
      const slots = macros(s)
      assert.ok(slots.length >= 8 && slots.length <= macroKeys.length)
      checkSubjects(s, new Set(slots.flatMap(({ targets }) => targets.map((t) => t.key))))
      assert.deepEqual(m.readMacros(slots), slots)
    }
    for (const recipe of Object.keys(m.recipes)) {
      const { settings: s } = m.randomScene(stock, { ...m.shuffleDefaults, recipe, seed: recipe })
      const slots = macros(s)
      assert.equal(new Set(slots.map((slot) => slot.label)).size, slots.length, recipe)
      assert.deepEqual(m.readMacros(slots), slots, recipe)
    }
  })
}
