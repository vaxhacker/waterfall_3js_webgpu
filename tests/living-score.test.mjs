import { test } from 'node:test'
import assert from 'node:assert/strict'
import { m } from './gpu-commands.mjs'
import { SensorPlayback } from './studio-pickup.mjs'
import { sampleSensors, withPatternDevice } from './studio-sensors.mjs'

const concert = m.tours.find((t) => t.name === 'Living Score')
const scene = (name) => m.preset(m.presets.findIndex((p) => p.name === name))

test('Living Score is playable and editable through ordinary routes, macros and scene files', () => {
  assert.equal(concert.cues.length, 9)
  const sources = new Set()
  for (const cue of concert.cues) {
    const s = scene(cue.scene)
    const patch = m.cueSettings(cue, m.preset(0))
    assert.deepEqual(patch.chainLanes, s.chainLanes)
    assert.deepEqual(patch.routes, s.routes)
    assert.ok(
      m
        .macros(s)
        .filter(
          (slot) =>
            slot.targets.some((t) => t.key.startsWith('audio')) &&
            slot.targets.some((t) => !t.key.startsWith('audio')),
        ).length >= 4,
      cue.scene,
    )
    const rig = new m.CameraRig()
    rig.frame(s)
    const save = m.sceneJSON(s, rig, new m.Simulation(), 0)
    const { settings: restored } = m.restoreScene(save, rig, new m.Simulation())
    assert.deepEqual(restored.routeAmounts, s.routeAmounts)
    assert.deepEqual(restored.chainLanes, s.chainLanes)
    assert.deepEqual(m.macros(restored), m.macros(s), cue.scene)
    const routes = Object.entries(s.chainLanes)
    assert.ok(routes.length >= 5)
    const frames = Array.from({ length: 180 }, (_, i) => {
      const time = i / 15
      return m.liveSettings(restored, { time, signalTime: time }, { value: 0, lane: () => i / 180 })
    })
    for (const [key, id] of routes) {
      assert.ok(s.routes[key] & 16)
      sources.add(id)
      const values = frames.map((f) => f[key])
      assert.ok(Math.max(...values) - Math.min(...values) > 1e-8, cue.scene + ' / ' + key)
    }
  }
  for (const i of [4, 5, 6, 12, 22, 23, 24, 25, 26, 27, 28, 29]) assert.ok(sources.has(i), 'missing score or sensor ' + i)
})

test('each pigment study delivers repeated pulses, a rising edge and a falling concentration above the pool', async () => {
  for (const name of ['The Blue Tributary', 'Carmine Returns', 'Porcelain Eddy']) {
    // Ten seconds of river time, so a scene in slow motion delivers as many pulses.
    const s = scene(name)
    const lanes = await sampleSensors(s, 10 / s.timeScale)
    const pigment = lanes.find((l) => l.level === 28)
    const levels = pigment.values.filter((_, i) => i % 3 === 0 && i > 150)
    assert.ok(pigment.fires.length >= 2, name)
    assert.ok(Math.min(...levels) < 0.34, name)
    assert.ok(Math.max(...levels) > 0.62 && Math.max(...levels) < 0.98, name)
    if (name === 'Carmine Returns') assert.equal(pigment.notes.length, pigment.fires.length)
  }
})

test('opening shoots pluck notes before and after the first wave of growth', async () => {
  for (const name of ['The Bell in the Leaf', 'The Third Shift']) {
    const s = scene(name)
    // This check isolates colonization. The native pass also runs the
    // simultaneous Wet pattern readback on the same bank.
    const chainLanes = Object.fromEntries(
      Object.entries(s.chainLanes).filter(([, id]) => id !== 24 && id !== 25),
    )
    const lanes = await sampleSensors({ ...s, chainLanes }, 16)
    const branches = lanes.find((l) => l.level === 26)
    assert.ok(branches.notes.length >= 6, name)
    assert.ok(branches.notes[0] < 3 * 25, name)
    assert.ok(
      branches.notes.some((i) => i > 4 * 25 && i < 11 * 25),
      name + ' needs notes between the dissolves',
    )
    assert.ok(branches.notes.at(-1) > 10 * 25, name)
    assert.equal(branches.notes.length, branches.fires.length)
  }
})

test('tour playback keeps scene trigger identity and applies depth once, leaving the glue detector raw', () => {
  const trace = [
    {
      level: 26,
      trigger: 27,
      values: [0.4, 0.8, 0.5, 0.3, 0.5, 0.4, 0.2, 0.7, 0.25],
      fires: [
        [0, 1, 0.001],
        [2, 4, 0.002],
      ],
    },
  ]
  const player = new SensorPlayback({ traces: [trace, trace, []], rate: 25 }, () => 42, m.detectorLanes)
  const state = scene('The Third Shift')
  const clock = new m.SceneClock(player.trigger)
  const notes = []
  function frame(cue, seconds) {
    player.frame(cue, seconds)
    clock.update({ ...state, audioSynth: 1 }, (i) => notes.push(i))
  }
  frame(0, 0)
  assert.equal(player.lane(26), 0.2)
  assert.equal(player.lane(27), 0.4)
  assert.equal(player.key(m.detectorLanes.indexOf(26)), 0.4)
  assert.equal(player.readTick(), 42)
  frame(0, 0.04)
  assert.deepEqual(notes, [0])
  frame(0, 0.08)
  assert.deepEqual(notes, [0, 3])
  frame(1, 0.08)
  assert.deepEqual(notes, [0, 3, 3])
  frame(1, 0)
  assert.deepEqual(notes, [0, 3, 3, 0])
  frame(2, 0)
  assert.equal(player.lane(26), 0)
  assert.equal(player.trigger(27), undefined)
})

if (process.env.CASCADE_DAWN)
  test('all live wet pattern pickups reach the mixer and active trigger routes retrigger', async () => {
    await withPatternDevice(async (device) => {
      for (const { scene: name } of concert.cues) {
        const s = scene(name)
        if (!(m.sceneMask(s) & (1 << m.sensorIndex(24)))) continue
        const lanes = await sampleSensors(s, 10, device)
        const wet = lanes.find((l) => l.level === 24)
        assert.ok(wet.peak > 0.001, name + ' no pattern')
        if (Object.values(s.chainLanes).includes(25)) {
          assert.ok(wet.fires.length >= 2, name + ' no accents')
          if (s.chainLanes.audioSynth === 25) assert.ok(wet.notes.length >= 2, name + ' missed keys')
        }
      }
    })
  })
