import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'sound/sequencer', 'instruments/synth/lofi-keys', 'settings/settings', 'tours/tours', 'scenes/scene-search', 'tours/tour-search', 'settings/recipe',
      'modulation/macros/macro-dials', 'modulation/macros/macro-presets', 'modulation/macros/macros', 'modulation/modulation', 'water/discharge', 'camera/camera', 'water/falls/nappe',
    ].map((name) => `export * from './src/simulation/${name}'`).join('\n'),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const tour = m.tours.find((t) => t.name === 'The Rain Camera')
const scene = (cue) => m.preset(m.sceneIndex(cue.scene))

test('the rain scores append to the existing bank and match the five keyboard buttons', () => {
  const original = [
    'Orchard dub', 'Rubber step', 'Contrary motion', 'Stutter acid', 'Tape chords',
    'Firefly keys', 'Quay steps', 'Negative space', 'Glass splice', 'Opal resolution',
  ]
  assert.deepEqual(m.synthPatterns.slice(0, original.length).map((part) => part.name), original)
  const heard = tour.cues.map(scene).filter((s) => s.audioSynth).map((s) => s.audioSynthPattern)
  assert.equal(new Set(heard).size, 5)
  assert.equal(heard.at(-1), heard[0])
  for (const part of m.rainKeys) {
    const id = m.synthPresets[part.name].audioSynthPattern
    assert.ok(id >= original.length && heard.includes(id))
    assert.equal(m.synthPatterns[id], part)
    for (const line of [part.bass, part.upper]) {
      assert.equal(new Set(line.map(([at]) => at)).size, line.length)
      for (const [at, , length] of line) assert.ok(at + length <= 32)
    }
  }
})

test('every exposure gets a full two-bar dissolve and the tour returns after four minutes', () => {
  assert.equal(tour.loop, true)
  assert.equal(tour.cues.length, 8)
  let elapsed = 0
  for (const cue of tour.cues) {
    const s = scene(cue)
    assert.equal(s.tempo, 64)
    assert.equal(s.audioTempo, s.tempo)
    assert.equal(s.intro, 0)
    assert.equal(m.cueSettings(cue, { ...m.defaults, audioLevel: 24 }).audioLevel, 24)
    const phrase = 2 * 240 / s.audioTempo
    assert.equal(cue.hold % phrase, 0)
    assert.ok(cue.mode.endsWith('morph'))
    assert.equal(cue.out + cue.in, phrase)
    elapsed += cue.hold + cue.out + cue.in
  }
  assert.equal(elapsed, 240)
  assert.equal(scene(tour.cues[0]).audioRoot, scene(tour.cues.at(-1)).audioRoot)
})

test('artist names find the matching photographs and their tour', () => {
  for (const [query, count] of [
    ['The Seven Fields of Aphelion', 5], ['Maux Boyle', 5], ['#seven-fields-of-aphelion', 5],
    ['Black Moth Super Rainbow', 2], ['B.M.S.R.', 2], ['Biosphere', 3], ['Geir Jenssen', 3],
    ['#the-rain-camera #lofi #ambient', 8],
  ]) {
    const hits = m.sceneCatalog().filter(m.sceneFilter(query)).filter((item) => item.group === tour.name)
    assert.equal(hits.length, count, query)
    assert.equal(m.searchTours(m.tours, query)[0], tour, query)
  }
})

test('camera and audio modulation stay paired through the weather and every variation keeps flowing', () => {
  for (const cue of tour.cues) {
    const s = scene(cue)
    const samples = [0, 1.875, 3.75, 7.5, 12, 15, 22.5, 30].map((t) => m.modulate(s, t))
    for (const bit of [1, 2, 4, 8]) {
      const linked = Object.keys(s.routes).filter((key) => s.routes[key] & bit)
      for (const audio of [false, true]) {
        const group = linked.filter((key) => key.startsWith('audio') === audio)
        assert.ok(group.some((key) => new Set(samples.map((q) => q[key])).size > 1), cue.scene)
      }
    }
    const bank = m.macros(s)
    const paired = bank.slice(0, 8).filter(({ targets }) => targets.some((t) => t.key.startsWith('audio')))
    assert.ok(paired.length >= 4, cue.scene)
    const anchors = ['audioGrainSize', 'audioSynthSweep', 'audioAccent']
    assert.ok(paired.some(({ targets }) => targets.some(({ key }) => anchors.includes(key))), cue.scene)
    assert.ok(paired.every(({ targets }) => targets.some((t) => !t.key.startsWith('audio'))))
    const moves = m.macroPresets(s).map(({ positions }) => positions)
    assert.equal(moves.length, 8)
    for (const slot of bank.slice(8)) assert.ok(slot.targets.every(t => t.key.startsWith('audio')))
    for (const move of [...moves, m.macroKeys.map(() => 0), m.macroKeys.map(() => 100)]) {
      const played = m.applyPatch(s, Object.fromEntries(move.map((value, i) => [m.macroKeys[i], value])))
      assert.ok(m.riverFlow(played) * (1 - played.freeze / 100) > 1, cue.scene)
      assert.ok(played.audioField && played.audioGrains && played.audioTapeBLevel > -60)
      assert.equal(played.audioLevel, s.audioLevel)
    }
  }
})

test('the lip stays in frame over the camera move in portrait and landscape', () => {
  for (const cue of tour.cues) {
    const s = scene(cue)
    const rig = new m.CameraRig()
    rig.frame(s)
    // Reference axis from channel.wgsl and the impact model. The close
    // shot covers the upper half of the water, the others reach the pool.
    const lip = rig.target.clone().set(-0.72, 6.48, -3.26)
    const pool = rig.target.clone().set(-0.53 + 0.38 * s.wind, 0, lip.z + m.jetSection(s, 1).distance)
    for (const aspect of [9 / 16, 16 / 9]) {
      const total = cue.hold + 2 * (cue.in + cue.out)
      for (let t = 0; t <= total; t += 0.5) {
        rig.clock = t * s.drift
        rig.arrival = t
        rig.update(aspect, s.fov, 0, s)
        const top = lip.clone().applyMatrix4(rig.vp)
        const toe = pool.clone().applyMatrix4(rig.vp)
        const inside = (p) => Math.max(Math.abs(p.x), Math.abs(p.y)) < 1 && p.z > 0 && p.z < 1
        assert.ok(inside(top), cue.scene)
        if (cue.scene !== 'The Listening Tube') assert.ok(inside(toe), cue.scene)
        assert.ok(top.y - toe.y > 0.7, cue.scene)
      }
    }
  }
})
