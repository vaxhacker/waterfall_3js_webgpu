import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { sampleSensors, reportRate } from './studio-sensors.mjs'
import { SensorPlayback } from './studio-pickup.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'settings/settings', 'tours/tours', 'scenes/scene-search', 'tours/tour-search', 'settings/recipe', 'scenes/sharing/config',
      'modulation/macros/macro-dials', 'modulation/macros/macro-presets', 'modulation/macros/macros', 'modulation/modulation', 'camera/camera', 'water/falls/nappe',
      'water/discharge', 'plants/growth', 'modulation/sensors/scene-detectors', 'instruments/grains/grain-score', 'instruments/drums/break-score', 'sound/sequencer', 'effects/echo/return-design',
    ].map((name) => `export * from './src/simulation/${name}'`).join('\n'),
  },
  bundle: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const tour = m.tours.find((t) => t.name === 'Future Sound of Manchester')
const shots = tour.cues.map((cue) => m.preset(m.sceneIndex(cue.scene)))

test('Manchester is a four-minute loop of seven searchable, editable presets', () => {
  assert.equal(tour.loop, true)
  assert.equal(shots.length, 7)
  assert.equal(tour.cues.reduce((t, cue) => t + cue.hold + cue.in + cue.out, 0), 240)
  const names = tour.cues.map((cue) => cue.scene)
  for (const query of ['F.S.O.L.', '#future-sound-of-london', '#the-future-sound-of-london', '#manchester #live-grains']) {
    const results = m.sceneCatalog().filter(m.sceneFilter(query)).filter((entry) => entry.group === tour.name)
    assert.deepEqual(results.map((entry) => entry.name), names, query)
    assert.ok(m.searchTours(m.tours, query).includes(tour), query)
  }
  for (const [i, cue] of tour.cues.entries()) {
    const s = shots[i]
    assert.deepEqual(m.validateSettings(s), s)
    assert.equal(s.audioTempo, 96)
    assert.equal(s.tempo, s.audioTempo)
    const twoBars = 480 / s.audioTempo
    assert.equal(cue.hold % twoBars, 0)
    assert.equal(cue.out + cue.in, twoBars)
    assert.equal(cue.mode, 'Soft morph')
    assert.equal(m.cueSettings(cue, { ...m.defaults, audioLevel: 27 }).audioLevel, 27)
  }
})

test('the water score leaves room for a drumless middle and returns one octave up', () => {
  const first = shots[0]
  const last = shots.at(-1)
  assert.equal(m.grainFigure(first).name, 'Rain line')
  assert.equal(m.grainFigure(last), m.grainFigure(first))
  assert.equal(first.audioRoot, last.audioRoot)
  assert.equal(last.audioGrainStride, first.audioGrainStride)
  assert.equal(last.audioPitch - first.audioPitch, 12)
  assert.equal(m.echoTime(first), 45 / first.audioTempo)
  assert.equal(m.echoTime(last), m.echoTime(first))
  assert.equal(shots[3].audioBeat, 0)
  assert.ok(shots[3].audioChoir > 0 && shots[3].audioReverse > 80)
  const rhythms = shots.filter((s) => s.audioBeat).map((s) => m.drumScore(s).name)
  assert.deepEqual(new Set(rhythms), new Set(['Towpath', 'Offcuts']))
  const dye = shots[2]
  assert.equal(m.grainFigure(dye).name, 'Red thread')
  assert.equal(m.grainFigure(dye).steps.length, 13)
  assert.equal(m.synthPatterns[dye.audioSynthPattern].name, 'Slate dub')
  assert.equal(m.synthPresets['Slate dub'].audioSynthPattern, dye.audioSynthPattern)
})

test('water moves the sampler and its notes light the crest without an external input', () => {
  for (const [i, s] of shots.entries()) {
    const name = tour.cues[i].scene
    assert.equal(s.audioField, 0)
    assert.equal(s.audioGrainLive, 100)
    assert.equal(s.audioGrainFreeze, 0)
    assert.ok(s.audioGrains && s.audioGrainBurst && s.audioGrainBurst < 100)
    assert.ok(s.audioRoar && s.audioSpray && s.audioResonance)
    assert.ok(s.audioMixGrainsTapeA > -60 && s.audioTapeALevel > -60)
    if (s.audioSynth) assert.ok(s.audioMixSynthTapeA > -60, name)
    assert.ok(s.audioReturnEchoFeedback && !s.audioReturnEchoBypass, name)
    const play = (input, tick) => m.modulate(s, 0, {
      value: 0,
      lane(id) {
        assert.ok(id >= 4 && id === s.chainLanes.audioPlayhead, name)
        return input
      },
      readTick: () => tick,
    })
    assert.ok(play(1, 0).audioPlayhead > play(0, 0).audioPlayhead, name)
    const frames = Array.from({ length: 128 }, (_, step) => play(0, step / 8))
    for (const key of ['crestGlint', 'sprayLight']) {
      assert.ok(new Set(frames.map((frame) => frame[key])).size > 1, `${name} ${key}`)
    }
    const samples = Array.from({ length: 40 }, (_, j) => m.modulate(s, j / 5))
    for (const oscillator of [1, 2, 4, 8]) {
      const keys = Object.keys(s.routes).filter((key) => s.routes[key] & oscillator)
      assert.ok(keys.some((key) => key.startsWith('audio')) && keys.some((key) => !key.startsWith('audio')), name)
      for (const key of keys) assert.ok(new Set(samples.map((frame) => frame[key])).size > 1, `${name} ${key}`)
    }
    const bank = m.macros(s)
    assert.ok(bank.filter(({ targets }) => targets.some((t) => t.key.startsWith('audio'))).length >= 6, name)
    const moves = m.macroPresets(s).map(({ positions }) => positions)
    assert.equal(moves.length, 8)
    for (const positions of [...moves, m.macroKeys.map(() => 0), m.macroKeys.map(() => 100)]) {
      const out = m.applyPatch(s, Object.fromEntries(positions.map((value, j) => [m.macroKeys[j], value])))
      assert.ok(m.riverFlow(out) > 1 && out.audioGrainLive === 100)
      assert.equal(out.audioLevel, s.audioLevel)
    }
  }
})

test('the actual sensors keep moving the sample position after their initial attack', async () => {
  for (const [i, s] of shots.entries()) {
    const survey = { rate: reportRate, traces: [await sampleSensors(s, 8)] }
    const playback = new SensorPlayback(survey, () => undefined, m.detectorLanes)
    const positions = new Set()
    // Ignore the first second so a steady or saturated lane cannot pass.
    for (let tick = reportRate; tick < 8 * reportRate; tick += 5) {
      const seconds = tick / reportRate
      playback.frame(0, seconds)
      positions.add(m.modulate(s, seconds, playback).audioPlayhead)
    }
    assert.ok(positions.size > 1, tour.cues[i].scene)
  }
})

test('the spillway grows through twelve bars before the next dissolve', () => {
  const s = shots[4]
  const duration = 12 * 240 / s.audioTempo
  assert.ok(duration < tour.cues[4].hold)
  assert.equal(m.growthAt(s, 0), 0.5)
  assert.equal(m.growthAt(s, duration / 2), 0.75)
  assert.equal(m.growthAt(s, duration), 1)
})

test('the crest and plunge remain in shot through each camera move and both dissolves', () => {
  for (const [i, cue] of tour.cues.entries()) {
    const s = shots[i]
    const camera = new m.CameraRig()
    camera.frame(s)
    const crest = camera.target.clone().set(-0.72, 6.48, -3.26)
    const pool = camera.target.clone().set(-0.53 + s.wind * 0.38, 0, crest.z + m.jetSection(s, 1).distance)
    for (const aspect of [9 / 16, 16 / 9]) {
      const end = cue.hold + 2 * (cue.in + cue.out)
      for (let t = 0; t <= end; t += 0.5) {
        camera.clock = t * s.drift
        camera.arrival = t
        camera.update(aspect, s.fov, 0, s)
        const top = crest.clone().applyMatrix4(camera.vp)
        const toe = pool.clone().applyMatrix4(camera.vp)
        for (const p of [top, toe]) {
          assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < 1 && p.z > 0 && p.z < 1, cue.scene)
        }
        assert.ok(top.y - toe.y > 0.9, cue.scene)
      }
    }
  }
})
