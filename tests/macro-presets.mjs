import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

export function macroPresetChecks(m) {
  const { applyPatch, macroKeys, macros, macroPresets, preset, presets } = m
  const patch = ({ positions }) => m.macroPresetPatch(positions, positions.length)

  test('manual silence survives macro moves, recall, sharing and modulation even at the endpoints', async () => {
    // The automatic rack gives the roar and hiss to Sens0R when connected.
    // Disconnect it so this test still drives both dials with Spray balance.
    const opening = preset(0)
    assert.deepEqual(macros(opening).slice(8).map(slot => slot.label), ['Canopy distance'])
    const base = { ...opening, routes: {}, routeAmounts: {}, chainLanes: {} }
    assert.equal(macros(base)[9].label, 'Spray balance')
    for (const [fader, source, floor] of [
      ['macro10', 'audioRoar', 0],
      ['macro10', 'audioSpray', 0],
      ['macro8', 'audioTapeBLevel', -60],
    ]) {
      for (const at of [0, 50, 100]) {
        const active = applyPatch(base, { [fader]: at })
        assert.ok(active[source] > floor)
        const silent = applyPatch(active, { [source]: floor })
        const saved = applyPatch(silent, m.unpackMacros(m.packMacros(silent)))
        for (const pos of [100, 0, 46]) {
          const moved = applyPatch(saved, { [fader]: pos })
          assert.equal(moved[source], floor, source)
          assert.equal(m.modulate({ ...moved, routes: { [fader]: 16 } }, 0.1, 0.9)[source], floor)
          assert.equal(applyPatch(moved, patch(macroPresets(moved)[0]))[source], floor)
        }
        const awake = applyPatch(saved, { [source]: base[source] })
        assert.ok(applyPatch(awake, { [fader]: at ? 0 : 100 })[source] > floor)
      }
      const scene = applyPatch(applyPatch(base, { [fader]: 37 }), { [source]: floor })
      const rig = new m.CameraRig(), sim = new m.Simulation()
      const url = await m.shareURL(m.sceneJSON(scene, rig, sim, 0), m.playSite)
      const recovered = m.restoreScene(await m.readShare(new URL(url).hash), rig, sim).settings
      assert.equal(applyPatch(recovered, { [fader]: 95 })[source], floor)
    }
    const manualFade = { ...m.makeTarget(base, 'macro1', 'audioSpray'), home: 0, low: 0 }
    assert.equal(m.targetValue(manualFade, 100), manualFade.high)
  })

  function checkList(settings) {
    const moves = macroPresets(settings)
    assert.equal(moves.length, m.primaryMacroCount)
    assert.equal(new Set(moves.map((move) => move.name)).size, moves.length)
    assert.equal(new Set(moves.map((move) => move.positions.join())).size, moves.length)
    for (const { name, description, positions } of moves) {
      assert.ok(name.trim() && description.trim())
      assert.equal(positions.length, macros(settings).length)
      assert.ok(positions.every((p) => Number.isFinite(p) && p > 0 && p < 100))
      assert.equal(positions.slice(0, m.primaryMacroCount).filter((p) => p === 50).length, 1)
    }
    for (const [j, key] of macroKeys.slice(0, m.primaryMacroCount).entries()) {
      const values = new Set(moves.map((move) => move.positions[j]))
      assert.equal(values.size, 8, key)
      assert.ok(Math.min(...values) < 45 && Math.max(...values) > 55, key)
    }
    return moves
  }

  test('every scene has a distinct score, eight macro presets and seven non-centre visual stops per fader', () => {
    assert.deepEqual(Object.keys(m.scores).sort(), [...new Set([...presets.map((p) => p.name), ...Object.keys(m.formerSettings)])].sort())
    const all = new Set()
    const openings = new Set()
    for (const [i, { name }] of presets.entries()) {
      const base = preset(i)
      const slots = macros(base).slice(0, m.primaryMacroCount)
      const [opening, ...parts] = m.scores[name]
      assert.deepEqual(parts.map(Math.abs).sort(), [1, 2, 3, 4, 5, 6, 7, 8], name)
      const moves = checkList(base)
      assert.equal(moves[0].name, opening, name)
      assert.ok(!openings.has(opening), opening)
      openings.add(opening)
      const states = slots.map(() => new Set())
      const players = slots.slice(0, 7).map(({ targets }) => targets.filter((t) => t.key.startsWith('audio')))
      // Each movement is read only. Keep the changes over the same base
      // until liveSettings samples the complete scene at each clock.
      const frames = []
      for (const [j, move] of moves.entries()) {
        assert.ok(move.name.length <= 23 && move.description.length <= 100, name)
        const vector = move.positions.join()
        assert.ok(!all.has(vector), name)
        all.add(vector)
        const part = parts[j]
        const lead = Math.abs(part) - 1
        assert.equal(Math.sign(move.positions[lead] - 50), Math.sign(part), name)
        const live = m.patchView(base, patch(move))
        frames.push(live)
        // A lead must carry the largest gesture. Even a quiet preset
        // gives a player a real move separate from the overall tone dial.
        const travel = move.positions.slice(0, m.primaryMacroCount).map((p) => Math.abs(p - 50))
        assert.equal(travel[lead], Math.max(...travel), name)
        assert.ok(players.some((part, n) =>
          travel[n] >= 10 && part.some((t) => live[t.key] !== base[t.key])), `${name} · ${move.name}`)
        assert.equal(live.audioLevel, base.audioLevel, name)
        assert.equal(live.audioTempo, base.audioTempo, name)
        assert.equal(live.audioRoom, base.audioRoom, name)
        assert.equal(live.routes, base.routes, name)
        for (const [n, { targets }] of slots.entries()) {
          const position = move.positions[n]
          const visual = []
          for (const t of targets) {
            const value = live[t.key]
            assert.equal(value, m.targetValue(t, position), name)
            assert.ok(value >= Math.min(t.low, t.high) && value <= Math.max(t.low, t.high), t.key)
            if (!t.key.startsWith('audio')) visual.push(value)
          }
          states[n].add(visual.join())
        }
      }
      // A different numeric stop can still produce the same picture when
      // all assigned controls are discrete or clamped. Compare the outputs.
      for (const [n, values] of states.entries()) assert.equal(values.size, 8, `${name} · ${slots[n].label}`)
      // A child route can override an otherwise distinct setting. Sample
      // the active routes, ice growth and liquid mixing at performance time.
      const voices = players.flat().map(({ key }) => key)
      const visuals = slots.map(({ label, targets }) => ({ label, visual: targets.filter(t => !t.key.startsWith('audio')) }))
      for (const [time, input] of [[0.451, 0.125], [3.17, 0], [17.06, 0.5]]) {
        const sampled = frames.map((s) => m.liveSettings(s, { signalTime: time, time }, input))
        // The eight sound settings remain distinct under the original
        // direct routes, even without the global cutoff and reverb.
        const sounds = sampled.map((s) => voices.map((key) => s[key]).join())
        assert.equal(new Set(sounds).size, 8, `${name} · players at ${time}s`)
        for (const { label, visual } of visuals) {
          const values = sampled.map((s) => visual.map((t) => s[t.key]).join())
          assert.equal(new Set(values).size, 8, `${name} · ${label} at ${time}s`)
        }
      }
      assert.equal(base.macroMap.length, 0, name)
    }
  })

  test('a moved or recalled bank keeps its score, whether the scene is dry, close, folded or suspended', () => {
    for (const [i, { name }] of presets.entries()) {
      const base = preset(i)
      const moves = macroPresets(base)
      const played = applyPatch(base, patch(moves[i % moves.length]))
      const stored = m.packMacros(played)
      const restored = applyPatch(base, m.unpackMacros(stored))
      assert.deepEqual(macroPresets(restored), moves, name)
      const centre = applyPatch(restored, m.sceneMasters.defaults)
      for (const slot of macros(base))
        for (const t of slot.targets) assert.equal(centre[t.key], base[t.key], name)
      assert.equal(m.packMacros(played), stored, name)
    }
  })

  test('selecting a preset preserves custom names, reversed ranges, blank slots and manual anchors', () => {
    const base = preset(0)
    const map = structuredClone(macros(base))
    for (const slot of map) slot.label = 'My sky'
    map[0].targets.length = 1
    const first = map[0].targets[0]
    const low = first.low
    first.low = first.high
    first.high = low
    first.curve = 2
    map[3].targets = []
    const changed = applyPatch({ ...base, macroMap: m.readMacros(map) }, { macro1: 64, flow: 7.625 })
    const before = structuredClone(changed)
    const moves = checkList(changed)
    for (const move of moves) {
      const preview = applyPatch(changed, patch(move))
      assert.equal(preview.flow, m.targetValue(changed.macroMap[0].targets[0], move.positions[0]))
      assert.deepEqual(preview.macroMap, changed.macroMap)
      assert.deepEqual(macroPresets(preview), moves)
    }
    assert.deepEqual(changed, before)
    const legacy = m.unpackMacros(readFileSync(new URL('./fixtures/macro-v120.json', import.meta.url), 'utf8'))
    const s = applyPatch(preset(m.presetIndex('Motor Oil Mirage')), legacy)
    const old = checkList(s)
    assert.deepEqual(macroPresets(applyPatch(s, patch(old[0]))), old)
  })

  test('a partial edit keeps the other leads in order and replaces the words on the changed fader', () => {
    const name = 'A Quiet Appetite'
    const base = preset(m.presetIndex(name))
    const original = macroPresets(base)
    const [, ...leads] = m.scores[name]
    for (const [row, lead] of leads.entries()) {
      const index = Math.abs(lead) - 1
      const bank = structuredClone(macros(base))
      bank[index].label = 'My light'
      bank[index].targets.pop()
      const edited = { ...base, macroMap: m.readMacros(bank) }
      const moves = checkList(edited)
      const recalled = applyPatch(base, m.unpackMacros(m.packMacros(edited)))
      assert.deepEqual(macroPresets(recalled), moves)
      for (const [r, move] of moves.entries()) {
        if (r === row) assert.equal(move.name, lead < 0 ? 'My light down' : 'My light up')
        else assert.equal(move.name, original[r].name)
        for (const [n, p] of move.positions.entries()) if (n < 8 && n !== index) assert.equal(p, original[r].positions[n])
      }
    }
  })
}
