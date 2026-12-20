import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'

const base = m.preset(0)
const events = (s, from, steps) => {
  const notes = []
  for (let j = 0; j < steps; j++) {
    const step = from + j
    const delay = step % 2 === 0 ? 0 : s.audioSwing / 100
    m.playBreak(s, step, (voice, f, amp) => notes.push([j + delay + f, voice, amp]))
  }
  return notes
}
test('Drum patterns are two bars long with an eight-bar fill cycle, safe at either swing extreme', () => {
  const distinct = new Set()
  for (const [id, score] of m.drumScores.entries()) {
    assert.ok(score.lines.every((line) => line.length === 32))
    for (const swing of [0, 17, 50])
      for (const audioBreaks of [0, 61, 100]) {
        const s = { ...base, audioBreakPattern: id, audioBreaks, audioSwing: swing, audioBreakShift: -11 }
        const notes = events(s, 0, 128)
        assert.deepEqual(notes, events(s, 128, 128))
        assert.ok(notes.length >= 60)
        assert.ok(
          notes.every(([t, voice, level]) => t >= 0 && t < 128 && voice <= 2 && level > 0 && level <= 1),
        )
        for (let v = 0; v < 3; v++) {
          const times = notes.filter(([, voice]) => voice === v).map(([t]) => t)
          assert.ok(times.length > 0)
          assert.ok(times.slice(1).every((t, i) => t > times[i]))
        }
        if (!swing && !audioBreaks) distinct.add(JSON.stringify(notes))
      }
  }
  assert.equal(distinct.size, m.drumScores.length)
})
test('Kick, snare and hat lanes match the scheduled hits with fractional swing and recover between rolls', () => {
  for (let id = 0; id < m.drumScores.length; id++) {
    const s = {
      ...base,
      audioBreakPattern: id,
      audioSwing: 32,
      audioBreaks: 66,
      audioTempo: 120,
      audioBreakFall: 112,
      audioBreakShift: -9,
      audioBeat: 0,
      audioBreakGhost: 87,
      audioBreakSnare: 120,
      chainLanes: { mist: 30, spray: 31, foam: 32 },
      routes: { mist: 16, spray: 16, foam: 16 },
      routeAmounts: { mist: { 16: 0.5 }, spray: { 16: 0.5 }, foam: { 16: 0.5 } },
      mist: 0,
      spray: 0,
      foam: 0,
    }
    m.validateSettings(s)
    assert.equal(m.sceneMask(s), 0)
    const notes = events(s, 0, 32)
    const release = s.audioBreakFall / 125
    for (let i = 0; i < 256; i++) {
      const tick = i / 8
      for (const voice of [0, 1, 2]) {
        let expected = 0
        for (const [time, part, amp] of notes) {
          if (part !== voice || time > tick || time + release <= tick) continue
          expected = Math.max(expected, Math.min(1, amp * (1 - (tick - time) / release) ** 2))
        }
        assert.ok(Math.abs(m.drumSignal(s, tick, 30 + voice) - expected) < 1e-9)
      }
    }
    for (const time of [0, 0.56, 7.25, 12.96, 31.5]) {
      const live = m.modulate(s, 20, {
        value: 0,
        lane: () => assert.fail('played score opened an audio detector'),
        readTick: () => time,
      })
      const silent = m.modulate(s, time / 8)
      assert.equal(live.mist, Math.round(100 * m.drumSignal(s, time, 30)))
      assert.deepEqual([silent.mist, silent.spray, silent.foam], [live.mist, live.spray, live.foam])
    }
  }
  assert.equal(m.drumSignal(base, 0, 4), 0)
  assert.equal(m.drumSignal(base, -0.01, 30), 0)
  for (const { id, name } of m.drumLanes) assert.equal(m.sensorLabel(id), name)
})
test('All break controls map, recipes keep harmony and room settings and muted drums contribute no notes', () => {
  const old = { ...base }
  for (const key of Object.keys(m.drumDials.defaults)) {
    delete old[key]
    assert.ok(m.assignable(key) && m.canMap(key), key)
  }
  assert.deepEqual(m.validateSettings(old), base)
  for (const { patch } of m.drumLooks) {
    const s = m.validateSettings({ ...base, ...patch })
    assert.ok(s.audioBeat > 0)
    for (const key of ['audioRoom', 'audioSynth', 'audioLevel', 'audioRing2Voice', 'audioEuclid'])
      assert.equal(s[key], base[key])
    assert.equal(events({ ...s, audioBreakKick: 0, audioBreakHats: 0, audioBreakSnare: 0 }, 0, 128).length, 0)
  }
})

test('Reverse Label couples the whole two-bar score to editable controls, even without sound', () => {
  const tour = m.tours.find((t) => t.name === 'Reverse Label')
  assert.equal(tour.cues.length, 8)
  assert.ok(tour.loop)
  const tempos = [84, 84, 112, 112, 168, 168, 168, 84]
  const rhythms = new Set()
  for (const [i, cue] of tour.cues.entries()) {
    const s = m.cueSettings(cue, m.defaults)
    assert.equal(s.tempo, tempos[i])
    assert.equal(s.audioTempo, s.tempo)
    assert.ok(s.audioBeat > 0 && !s.audioMixDrumsMute && s.flow > 0)
    if (i === 1 || i === 7) assert.ok(s.rain > 0 && s.weather === 'Drizzle')
    rhythms.add(m.drumScore(s).name)
    assert.deepEqual(new Set(Object.values(s.chainLanes)), new Set([30, 31, 32]))
    const keys = Object.keys(s.chainLanes)
    const moved = new Set()
    for (let tick = 0; tick < 32; tick += 0.25) {
      const now = m.modulate(s, (tick * 15) / s.audioTempo)
      for (const key of keys) if (now[key] !== s[key]) moved.add(key)
      if (moved.size === keys.length) break
    }
    for (const key of keys) {
      assert.ok(moved.has(key), key)
      assert.equal(s.routes[key], 16)
      const amount = s.routeAmounts[key][16]
      assert.equal(amount, Math.round(amount * 100) / 100)
    }
    const bank = m.macros(s)
    const voices = bank.filter((slot) => slot.targets.some((t) => t.key.startsWith('audio')))
    assert.ok(voices.length >= 5, cue.scene)
    // Keep independent control of breaks, synth, tape and master tone.
    const original = ['audioBreaks', 'audioSynthSweep', 'audioTapeAWow', 'audioCutoff']
    const owners = original.map((key) => bank.findIndex((slot) => slot.targets.some((t) => t.key === key)))
    assert.ok(!owners.includes(-1) && new Set(owners).size === original.length, cue.scene)
  }
  assert.equal(rhythms.size, 5)
})
