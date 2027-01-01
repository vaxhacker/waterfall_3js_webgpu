import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MusicDocuments, MusicHistory, MusicProject, MusicTransport, addDevice, programSource, takeOff, trackDevices,
} from './midi/workstation.mjs'
import { random, rounds, seed } from './music-chaos.mjs'

const keys = [0, 11, 47, 59, 60, 72, 115, 127]
const chain = (p, n) => trackDevices(p, n).filter(d => d.entry.key.startsWith('chain:'))

// A split before Transpose accepts different notes from a split after it.
// Predict both edges directly from the requested edits, independent of the
// song writer and of the caches that the MIDI and audio paths share.
function expectedNotes({ n, splitFirst, pitch, range, bypass }) {
  const events = []
  for (const [i, source] of keys.entries()) {
    const note = source + (bypass ? 0 : pitch)
    const atSplit = splitFirst ? source : note
    if (atSplit < range.lowNote || atSplit > range.highNote || note < 0 || note > 127) continue
    events.push([i / 4, 0x90 + n - 1, note, 40 + n], [i / 4 + 1 / 16, 0x80 + n - 1, note, 0])
  }
  return events
}

function verify(p, tracks, label) {
  const wire = p.sequence.messages().filter(e => e.bytes[0] >= 0x80 && e.bytes[0] < 0xa0)
  const inputs = p.audioInputSources()
  let total = 0
  for (const track of tracks) {
    const { n, splitFirst, pitch, range, bypass, patch, bus, send, to } = track
    const rows = chain(p, n)
    const where = `${label} · track ${n}`
    const order = splitFirst ? ['range', 'pitch'] : ['pitch', 'range']
    assert.deepEqual(rows.map(d => d.entry.key), [...order, 'glassfin'].map(id => `chain:${id}`), where)
    const transpose = rows[Number(splitFirst)]
    assert.equal(transpose.bypassed, bypass, where)
    assert.deepEqual(transpose.settings.read(), { semitones: pitch }, where)
    assert.deepEqual(rows[Number(!splitFirst)].settings.read(), range, where)
    assert.deepEqual(rows[2].settings.read(), patch, where)
    assert.equal(rows[2].bypassed, track.muted, where)
    assert.equal(p.audioTo(n), to, where)
    const routed = tracks.filter(t => t.to === bus && !t.muted).map(t => t.n)
    assert.deepEqual((inputs.get(bus) ?? []).map(s => s.channel), routed, where)
    assert.equal(p.sendLevel(bus, 'A'), send, where)
    const events = wire.filter(e => (e.bytes[0] & 15) === n - 1).map(e => [e.seconds, ...e.bytes])
    assert.deepEqual(events, expectedNotes(track), where)
    total += events.length
  }
  assert.equal(wire.length, total, `${label} · notes on another channel`)
}

function desk() {
  const p = new MusicProject()
  return new MusicDocuments(p, new MusicTransport(p))
}

async function exercise(round) {
  const roll = random(`song/${round}`)
  const pick = list => list[Math.floor(roll() * list.length)]
  const docs = desk(), copy = desk(), p = docs.project
  const history = new MusicHistory(docs)
  try {
    p.sequence.clock(120, 16)
    const start = [1, 2, 3].map(n => {
      const bus = p.addAudioTrack()
      assert.equal(p.addMidiTrack(), n)
      p.sequence.setNotes(n, {
        length: 16, notes: keys.map((note, i) => ({ at: i * 2, length: 0.5, note, velocity: 40 + n })),
      })
      for (const id of ['pitch', 'range', 'glassfin']) addDevice(p, n, `chain:${id}`)
      const patch = chain(p, n)[2].settings.factory[0].patch
      return {
        n, bus, to: bus, send: -60, pitch: 0, splitFirst: false,
        bypass: false, muted: false, range: { lowNote: 0, highNote: 127 }, patch,
      }
    })
    history.look()
    verify(p, start, 'start')
    const fork = history.line.at
    const versions = []
    for (const side of [0, 1]) {
      const tracks = structuredClone(start)
      // Edit two identical chains while the third keeps its settings. Make
      // the two outputs share a strip. Only one branch splits them again.
      history.begin()
      for (let i = 0; i < 12; i++) {
        const track = tracks[(i % 2) + side]
        const { n, bus } = track
        const rows = chain(p, n)
        const pitch = rows[Number(track.splitFirst)]
        const range = rows[Number(!track.splitFirst)]
        const synth = rows[2]
        if (i % 4 < 2) {
          const preset = pick(synth.settings.factory)
          track.program = `factory:${preset.name}`
          programSource(synth).load(track.program)
          track.patch = structuredClone(preset.patch)
          pitch.moveTo(range.index)
          track.splitFirst = !track.splitFirst
        }
        track.pitch = pick([-48, -12, -1, 1, 12, 48])
        pitch.settings.write({ semitones: track.pitch })
        // Recall one branch with Transpose still audible. Either split at 60
        // passes middle C before the final pitch shift, even at ±48 semitones.
        const keepPitch = side === 1 && i === 11
        track.bypass = i % 4 >= 2 && !keepPitch
        pitch.setBypassed(track.bypass)
        const split = keepPitch ? 60 : pick([0, 48, 59, 60, 127])
        track.range = roll() < 0.5 ? { lowNote: 0, highNote: split } : { lowNote: split, highNote: 127 }
        range.settings.write({ ...track.range })
        assert.throws(() => range.settings.write({ lowNote: 64, highNote: 63 }), RangeError)
        const turn = { bloom: pick([0, 100]), fine: Math.floor(61 * roll()) - 30, feedback: pick([0, 100]) }
        synth.settings.write(turn)
        Object.assign(track.patch, turn)
        track.muted = i === 3 || i === 6 || (i === 10 && side === 0)
        synth.setBypassed(track.muted)
        track.to = i < 6 || side === 1 ? tracks[side].bus : bus
        p.routeAudio(n, track.to)
        track.send = pick([-60, -12, 0, 6])
        p.setSend(bus, 'A', track.send)
        await Promise.resolve()
        assert.equal(history.line.at, fork, 'a held gesture must stay together')
        verify(p, tracks, `branch ${side} turn ${i}`)
      }
      history.end()
      assert.equal(history.back(), fork)
      versions.push({ id: history.line.at, tracks, file: docs.save() })
      assert.ok(history.undo())
      verify(p, start, 'undo')
    }

    for (const { id, tracks, file } of versions) {
      assert.ok(history.go(id))
      verify(p, tracks, `jump to ${id}`)
      assert.ok(docs.save() === file, `history changed the song at ${id}`)
      // The session remembers the last-selected preset after an edit.
      for (const { n, program } of tracks) {
        if (program) assert.deepEqual(programSource(chain(p, n)[2]).current(), { id: program, edited: true })
      }

      copy.load(file)
      verify(copy.project, tracks, `open ${id}`)
      assert.ok(copy.save() === file, `reopening changed the song at ${id}`)
      // Reinserting a removed processor restores its controls and enables it.
      const next = structuredClone(tracks)
      const target = pick(next.filter(t => t.bypass))
      takeOff(chain(p, target.n)[Number(target.splitFirst)])
      history.look()
      addDevice(p, target.n, 'chain:pitch')
      history.look()
      target.bypass = false
      target.splitFirst = true
      verify(p, next, 'reinsert')
      assert.ok(history.undo())
      assert.ok(!chain(p, target.n).some(d => d.entry.key === 'chain:pitch'))
      assert.ok(history.redo())
      verify(p, next, 'redo reinsertion')
    }
  } finally {
    history.close()
    for (const d of [docs, copy]) {
      d.transport.close()
      d.project.close()
    }
  }
}

test(`interleaved slider edits keep notes, presets and outputs on their history branch · seed ${seed}`, async () => {
  for (let i = 0; i < rounds; i++) {
    try {
      await exercise(i)
    } catch (error) {
      error.message = `MUSIC_CHAOS_SEED=${seed} MUSIC_CHAOS_ROUNDS=${i + 1} · ${error.message}`
      throw error
    }
  }
})
