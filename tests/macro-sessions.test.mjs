import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'

const tour = m.tours.find((t) => t.openMacros)
test('Macro Sessions schedules twelve public two-fader moves with audible and visual targets', () => {
  assert.equal(tour.name, 'Macro Sessions')
  assert.equal(tour.cues.length, 12)
  const seen = new Set()
  for (const cue of tour.cues) {
    assert.deepEqual(cue.settings.macroMap, [])
    const expected = m.macros(cue.settings)
    const s = m.cueSettings(cue, m.defaults)
    assert.deepEqual(s.macroMap, expected, cue.scene)
    assert.deepEqual(cue.settings.macroMap, [])
    const scene = m.preset(m.sceneIndex(cue.scene))
    assert.deepEqual(
      Object.keys(scene.routes).filter((k) => scene.routes[k] & 12),
      [],
      cue.scene,
    )
    for (const key of Object.keys(scene.routes)) assert.equal(s.routes[key], scene.routes[key])
    const moves = m.macroKeys.filter((k) => s.routes[k])
    assert.equal(moves.length, 2)
    assert.equal(moves.filter((k) => s.routes[k] === 4).length, 1)
    assert.equal(moves.filter((k) => s.routes[k] === 8).length, 1)
    const faders = m.macros(s)
    const states = Array.from({ length: 61 }, (_, tick) => m.modulate(s, (cue.hold * tick) / 60))
    for (const key of moves) {
      const fader = faders[m.macroKeys.indexOf(key)]
      seen.add(fader.label)
      const pos = states.map((x) => x[key])
      assert.ok(Math.max(...pos) - Math.min(...pos) > 22, cue.scene + ' ' + key + ' moves')
      assert.ok(Math.min(...pos) > 0 && Math.max(...pos) < 100)
      assert.equal(pos[0], 50)
      const affected = fader.targets.filter((t) => states.some((x) => x[t.key] !== s[t.key]))
      assert.ok(
        affected.some((t) => !t.key.startsWith('audio')),
        cue.scene + ' ' + fader.label,
      )
      assert.ok(affected.every((t) => states.every((x) => Number.isFinite(x[t.key]))))
    }
    assert.ok(states.every((x) => x.audioLevel === m.defaults.audioLevel))
    assert.deepEqual(m.validateSettings(s), s)
  }
  assert.ok(seen.size >= 22)
})

test('tour gesture handoff keeps the other fader and direct routes alive and the preset immutable', () => {
  for (const cue of tour.cues) {
    const base = cue.settings
    const original = JSON.stringify(base)
    const [lead, answer] = m.macroKeys.filter((k) => base.routes[k])
    const now = 2.25
    const clock = (t) => m.modulate(base, t)
    const touch = m.performMacros(base, { [lead]: 74 }, now, 0)
    assert.equal(touch.routes[lead], undefined)
    assert.equal(touch.routes[answer], base.routes[answer])
    assert.equal(touch.routeAmounts[lead], undefined)
    assert.equal(touch.routeRanges[lead], undefined)
    for (const t of [now, now + 0.25, now + 1.5]) {
      assert.equal(m.modulate(touch, t)[lead], 74)
      assert.ok(Math.abs(m.modulate(touch, t)[answer] - clock(t)[answer]) < 1e-6)
    }
    assert.equal(m.performMacros(base, { bloom: 1 }, now, 0), undefined)
    assert.equal(m.performMacros(base, { macro4: 0, flow: 1 }, now, 0), undefined)
    const end = m.settleTourMacros(touch, now + 1.5, 0)
    assert.equal(end.routes[answer], undefined)
    assert.equal(end[lead], 74)
    assert.ok(Math.abs(end[answer] - clock(now + 1.5)[answer]) < 1e-6)
    assert.deepEqual(m.validateSettings(end), end)
    assert.equal(JSON.stringify(base), original)
  }
})

test('macro assignment stays with its scene throughout the transition, including a takeover mid-blend', () => {
  const src = tour.cues[0],
    target = tour.cues[1]
  const track = new m.SlideTrack()
  const frame = (dt) => track.advance(dt, 0, src.settings, { ...src, hold: 0 }, 1, target.settings)
  const first = frame(0.25)
  const slots = m.macros(src.settings)
  assert.deepEqual(m.macros(first.settings), slots)
  const played = m.performMacros(first.settings, { macro1: 80 }, 2.5, 0)
  track.take(Object.fromEntries(Object.entries(played).filter(([key, value]) => value !== first.settings[key])), () => true)
  const near = frame(0.18)
  assert.equal(near.settings.routes.macro1, undefined)
  assert.ok(near.settings.macro1 > 75)
  assert.equal(m.macros(near.settings)[0].label, slots[0].label)
  const last = frame(3)
  assert.equal(last.complete, true)
  // The fader and what it moved go along. The next scene keeps its own bank.
  const moved = ['macro1', ...slots[0].targets.map(({ key }) => key)]
  const other = Object.keys(last.settings).filter((key) => last.settings[key] !== target.settings[key])
  assert.ok(other.length && other.every((key) => moved.includes(key)), `also changed ${other}`)
  assert.deepEqual(last.authored, target.settings)
  assert.equal(last.settings.macro1, 80)
})

test('A/B keeps automatic macro routes attached to each scene as the mix changes', () => {
  const [a, b] = [1, 4].map((i) => tour.cues[i])
  const mix = new m.Crossfader({ index: m.sceneIndex(a.scene), settings: a.settings }, m.sceneIndex(b.scene))
  mix.seek(1)
  mix.edit(b.settings)
  const left = m.macros(a.settings), right = m.macros(b.settings)
  for (const position of [0.3, 0.7, 0.2]) {
    mix.seek(position)
    const frame = mix.frame()
    assert.deepEqual(m.macros(frame.settings), mix.reverse ? right : left)
    assert.deepEqual(m.macros(frame.target), mix.reverse ? left : right)
  }
  assert.equal(a.settings.macroMap.length, 0)
  assert.equal(b.settings.macroMap.length, 0)
})

test('a display change reaches both decks without resetting their feedback history', () => {
  const s = { ...m.preset(0), routes: { rateA: 16, flow: 1 } }
  const mix = new m.Crossfader({ index: 0, settings: s }, 0)
  mix.seek(1)
  mix.edit({ ...s })
  const phases = ['A', 'B'].map((side, i) => m.modulate(mix.slot(side).settings, 1, 0.1 + i * 0.2).lfoClock.cycles)
  mix.display({ ...s, quality: 'Low' })
  for (const [i, side] of ['A', 'B'].entries()) {
    const current = m.modulate(mix.slot(side).settings, 1, 0)
    assert.equal(current.quality, 'Low')
    assert.deepEqual(current.lfoClock.cycles, phases[i])
  }
})

test('capturing the mix on the opposite deck leaves the original feedback clock alone', () => {
  for (const position of [0, 0.3, 0.75, 1]) {
    const settings = { ...m.preset(0), routes: { rateA: 16, flow: 1 } }
    const mix = new m.Crossfader({ index: 0, settings }, 0)
    mix.seek(position)
    if (mix.reverse) mix.edit({ ...settings })
    const before = m.modulate(mix.frame().settings, 1, 0.1)
    mix.capture(m.opposite(mix.side))
    m.modulate(mix.frame().settings, 0, 0)
    mix.seek(position)
    const back = m.modulate(mix.frame().settings, 1, 0)
    assert.deepEqual(back.lfoClock.cycles, before.lfoClock.cycles)
    assert.equal(back.flow, before.flow)
  }
})

test('a fresh A/B deck never jumps back to an edit timestamp from its previous simulation', () => {
  const first = { ...m.preset(0), rateA: 0.25, routes: { flow: 1 }, depthA: 10 }
  const edited = m.retune(first, { ...first, rateA: 1 }, 1)
  const mix = new m.Crossfader({ index: 0, settings: edited }, 0)
  const checkFresh = (s) => {
    for (const t of [0.999, 1, 1.001])
      assert.ok(Math.abs(m.modulate(s, t).lfoClock.cycles[0] - t) < 1e-10)
  }
  mix.swap()
  mix.capture('A')
  checkFresh(mix.active.settings)
  assert.equal(mix.slot('B').settings.lfoClock.time, 1)
  const saved = mix.serialize(2)
  assert.equal(saved.b.patch.lfoClock, undefined)
  // Older files carried a clock even on the deck without a saved simulation.
  saved.b.patch.lfoClock = edited.lfoClock
  const restored = m.Crossfader.restore(saved)
  checkFresh(restored.slot('B').settings)
  // An authored phase at the start of a scene is still meaningful.
  saved.b.patch.lfoClock = { ...m.initialClock, cycles: [0.125, 0, 0, 0] }
  assert.deepEqual(m.Crossfader.restore(saved).serialize().b.patch.lfoClock, saved.b.patch.lfoClock)
  mix.seek(1)
  assert.deepEqual(m.Crossfader.restore(mix.serialize(1)).active.settings.lfoClock, edited.lfoClock)
})

test('custom tour links keep the Macros option while old and presentation scripts still load', async () => {
  const link = await m.tourURL(tour)
  assert.match(link, /#t=[a-z0-9]+$/)
  assert.equal(await m.readTour(new URL(link).hash), tour)
  const copy = { ...tour, name: 'A shorter duet', loop: false, cues: tour.cues.slice(-2) }
  const url = await m.tourURL(copy)
  const restored = await m.readTour(new URL(url).hash)
  assert.ok(m.sameTour(copy, restored))
  assert.equal(restored.openMacros, true)
  const off = m.parseTour(JSON.stringify({ ...copy, openMacros: false }))
  assert.ok(!off.openMacros)
  assert.ok(!m.sameTour(copy, off))
  for (const bad of [null, 'yes', 0])
    assert.throws(() => m.parseTour(JSON.stringify({ ...copy, openMacros: bad })))
})
