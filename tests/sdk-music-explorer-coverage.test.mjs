// Exercise the field addresses the mounted desk actually exposes. A catalog
// entry without a control, or an alias without a real row, cannot pass.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'

async function explorer(t, setup) {
  const { desk, window, api, errors } = musicDesk(t)
  const { project: p, shell } = desk
  window.Element.prototype.checkVisibility ??= function () { return this.isConnected }
  setup(p, api)
  const before = desk.documents.save()
  await desk.launcher.open('explorer')
  await shell.updateComplete
  const view = shell.shadowRoot.querySelector('music-explorer')
  const settle = async () => {
    await view.updateComplete
    await new Promise(done => setTimeout(done))
    await view.updateComplete
    assert.deepEqual(errors.map(error => error.message), [])
  }
  await settle()
  const rows = () => {
    const fields = new Map()
    const visit = row => {
      if (row.id.startsWith('~')) return
      if (row.field) {
        assert.equal(fields.has(row.id), false, 'Duplicate ' + row.id)
        assert.equal(row.controls.length, 1)
        fields.set(row.id, row.field)
      } else row.children?.forEach(visit)
    }
    view.shadowRoot.querySelector('tree-view').nodes.forEach(visit)
    return fields
  }
  const read = id => {
    const field = rows().get(id)
    assert.ok(field, id)
    return field
  }
  const menu = id => {
    const host = window.document.createElement('div')
    api.render(read(id).view(), host)
    const picker = host.querySelector('music-dropdown')
    assert.ok(picker, id)
    return picker
  }
  const choose = async (id, value) => {
    menu(id).dispatchEvent(new window.CustomEvent('drop-choose', { detail: value }))
    await settle()
  }
  const move = async (id, value) => {
    const host = window.document.createElement('div')
    api.render(read(id).view(), host)
    const slider = host.querySelector('input[type=range]')
    assert.ok(slider, id)
    slider.valueAsNumber = value
    slider.dispatchEvent(new window.Event('input', { bubbles: true }))
    await settle()
  }
  rows()
  assert.equal(desk.documents.save(), before, 'Reading the tree must leave the saved song intact')
  assert.equal(desk.desktop.isOpen('midi'), false)
  return { desk, p, api, window, view, settle, read, rows, choose, menu, move }
}

test('Explorer addresses installed processors and every fixed stage once without a second transport', async t => {
  const { p, rows, read, settle } = await explorer(t, (p, api) => {
    const bus = p.addAudioTrack()
    api.addStripDevice(p, bus, 'strip:EQ')
    api.addStripDevice(p, bus, 'strip:EQ')
  })
  const bus = p.tracks.audio[0]
  const fields = rows()
  assert.equal([...fields.keys()].filter(id => id.startsWith(bus + '/') && id.endsWith('#power')).length, 2)
  for (const key of ['audioLevel', 'tempo', 'audioSwing', 'audioTempo', 'audioRoot'])
    assert.ok(![...fields.values()].some(field => field.studioKey === key), key)
  for (const lane of 'ABCD') {
    for (const key of ['shape', 'rate', 'depth']) {
      const path = 'modulation/lfo/' + lane + '#' + key + lane
      assert.ok(fields.has(path), path)
    }
  }
  for (let tap = 1; tap <= 16; tap++) {
    for (const suffix of ['Level', 'Pan', 'Spacing', 'Feedback', 'Tone', 'Timing']) {
      const path = 'TapeA/echo#audioReturnEchoTap' + tap + suffix
      assert.ok(fields.has(path), path)
    }
  }
  for (const place of [bus, 'TapeA', 'TapeB', 'Master']) {
    for (const suffix of ['Low', 'Mid', 'Hz', 'High', 'Model', 'Bypass']) {
      const key = 'audioTone' + place + suffix
      assert.equal(read(place + '#' + key).studioKey, key)
    }
  }
  for (const [path, key] of [
    ['TapeA/echo', 'audioReturnEchoFeedback'],
    ['TapeB/reverb', 'audioRoom'],
    ['Master/limiter', 'audioLimiterCeiling'],
    ['modulation/sensor/compressor', 'chainCompRatio'],
  ]) {
    const control = read(path + '#' + key)
    assert.equal(control.value, p.settings[key])
    const saved = control.value
    control.restore(saved === 1 ? 2 : key === 'audioLimiterCeiling' ? -12 : 1)
    await settle()
    assert.notEqual(p.settings[key], saved)
    read(path + '#' + key).restore(saved)
    await settle()
    assert.equal(p.settings[key], saved)
  }
  assert.ok([...fields.keys()].some(id => id.startsWith('Master/stereoizer#')))
  const stale = read(bus + '#audioTone' + bus + 'High')
  const pan = 'audioMix' + bus + 'Pan'
  p.route({ key: pan, bit: 2, amount: .5 })
  await settle()
  const alias = read('modulation/lfo/B/destinations#' + pan)
  p.removeAudioTrack(bus)
  assert.equal(p.addAudioTrack(), bus)
  stale.restore(3)
  alias.restore(47)
  await settle()
  assert.equal(p.settings[stale.key], 0)
  assert.equal(p.settings[pan], 0)
})

test('Tape To shares Four inputs and keeps session assignments out of song history and resets', async t => {
  const { desk, p, view, read, rows, choose, menu, settle } = await explorer(t, p => {
    p.addAudioTrack()
    p.addMidiTrack()
  })
  const main = 'Master#tape-to'
  const bus = p.tracks.audio[0]
  const strip = bus + '#tape-to'
  assert.deepEqual([...rows().keys()].filter(id => id.endsWith('#tape-to')), [strip, main])
  assert.equal(read(main).value, '0')
  assert.equal(read(strip).value, '0')
  const saved = desk.documents.save()
  desk.history.look()
  const size = desk.history.size
  const before = read(main)
  await choose(strip, '2')
  assert.match(menu(main).read()[1].blocked, /In use by /)
  before.restore('1')
  await settle()
  assert.equal(read(main).value, '0', 'an open menu cannot take an occupied stereo pair')
  await choose(strip, '3')
  await choose(main, '1')
  assert.equal(menu(main).text, 'Tracks 1/2')
  assert.deepEqual([...menu(strip).read()].filter(row => row.blocked).map(row => row.id), ['1', '2'])
  await choose(strip, '2')
  assert.equal(menu(strip).text, 'Track 3')
  assert.equal(read(main).value, '1')
  for (const id of [main, strip]) {
    assert.equal(view.comparison.original(id, read(id)), undefined)
    assert.ok(!view.comparison.changed.has(id))
    assert.ok(!view.comparison.recipe.includes(id))
    view.comparison.restore(id)
  }
  assert.equal(read(main).value, '1')
  assert.equal(read(strip).value, '3')
  desk.history.look()
  assert.equal(desk.history.size, size)
  assert.equal(desk.documents.save(), saved)
  const stale = read(strip)
  p.removeAudioTrack(bus)
  assert.equal(p.addAudioTrack(), bus)
  stale.restore('4')
  await settle()
  assert.equal(read(strip).value, '0', 'reusing a bus leaves its replacement disconnected')
})

test('Explorer preserves MIDI taps, rejects feedback and switches the active output with the instrument', async t => {
  const { desk, p, api, window, read, settle, rows, choose, menu } = await explorer(t, p => {
    p.addMidiTrack()
    p.addMidiTrack()
    p.addMidiTrack()
  })
  const s = p.sequence
  await choose('1#midi-from', 'channel:2')
  await choose('1#midi-tap', 'pre')
  assert.equal(s.routeSummary(1).feed.stage, 'channel-pre')
  assert.equal(s.routeSummary(1).feed.source, 2)
  await choose('1#midi-to', '2')
  assert.equal(s.routeSummary(1).to, undefined)
  await choose('1#midi-to', '3')
  assert.equal(s.routeSummary(1).to, 3)
  const stale = menu('1#midi-to')
  const uid = api.addDevice(p, 1, 'wf33')
  await settle()
  assert.equal(rows().has('1#midi-to'), false)
  assert.equal(read('1#audio-to').value, p.audioTo(1))
  stale.dispatchEvent(new window.CustomEvent('drop-choose', { detail: '0' }))
  assert.equal(s.routeSummary(1).to, 3)
  await choose('1#audio-to', 'off')
  assert.equal(p.audioTo(1), 'off')
  const tracks = p.tracks.audio.length
  await choose('1#audio-to', '+')
  assert.equal(p.tracks.audio.length, tracks + 1)
  assert.ok(p.tracks.audio.includes(p.audioTo(1)))
  api.trackDevices(p, 1).find(device => device.uid === uid).remove()
  await settle()
  assert.equal(read('1#midi-to').value, '3')
  const saved = desk.documents.save()
  await choose('1#midi-from', '')
  assert.ok(!rows().has('1#midi-tap'))
  desk.documents.load(saved)
  await settle()
  assert.equal(read('1#midi-tap').value, 'pre')
  assert.equal(read('1#midi-to').value, '3')
  assert.equal(desk.desktop.isOpen('midi'), false)
})

test('Explorer keeps audio taps, groups, sends and return modes in the same routing graph', async t => {
  const { desk, p, choose, read, rows, settle } = await explorer(t, p => {
    p.addAudioTrack()
    p.addAudioTrack()
    p.addReturn()
  })
  const [a, b] = p.tracks.audio
  const c = p.returnChannel('C')
  await choose(a + '#audio-from', b)
  await choose(a + '#audio-tap', 'mixer')
  assert.equal(p.stripFeeds[a].bus, b)
  assert.equal(p.stripFeeds[a].stage, 'mixer')
  await choose(a + '#audio-to', b)
  assert.equal(p.submix[a], undefined, 'A cannot return to its input')
  await choose(a + '#audio-to', 'sends')
  assert.equal(p.submix[a], 'sends')
  await choose(c + '#send-mode', 'pre')
  assert.equal(p.returnMode('C'), 'pre')
  await choose(c + '#audio-to', b)
  assert.equal(p.returnOutput('C'), b)
  assert.equal(rows().has(b + '#send-C'), false)
  read('TapeA#send-B').restore(true)
  await settle()
  assert.equal(p.sendEnabled('A', 'B'), true)
  const file = desk.documents.save()
  read('TapeA#send-enabled-B').restore(false)
  await settle()
  assert.equal(p.sendEnabled('A', 'B'), false)
  desk.documents.load(file)
  await settle()
  assert.equal(p.sendEnabled('A', 'B'), true)
  assert.equal(read(c + '#send-mode').value, 'pre')
  assert.equal(read(a + '#audio-tap').value, 'mixer')
  const removed = read(c + '#audio-to')
  p.removeReturn('C')
  removed.restore('main')
  await settle()
  assert.ok(!rows().has(c + '#audio-to'))
})

test('PX automation edits both lanes independently and never turns the song clock', async t => {
  const { desk, p, choose, move, read, settle, rows } = await explorer(t, (p, api) => {
    p.addMidiTrack()
    p.sequence.setGenerator(1, { active: null, patches: {}, px: true })
    p.addAudioTrack()
  })
  const { sequence } = p
  const clock = sequence.tempo
  const id = '1/1:px#'
  const key = 'audioMix' + p.tracks.audio[0] + 'Pan'
  const fields = rows()
  for (const letter of 'AB') {
    for (let step = 1; step <= 24; step++) {
      const path = id + 'lane' + letter + '-step' + step
      assert.ok(fields.has(path), path)
    }
  }
  const original = read(id + 'laneB-target')
  const originalLane = sequence.pattern(1).lanes[1]
  assert.equal(original.value, '')
  await choose(id + 'laneB-target', key)
  read(id + 'laneB-target').restore(original.value, original.snapshot())
  await settle()
  assert.deepEqual(sequence.pattern(1).lanes[1], originalLane)
  await choose(id + 'laneB-target', key)
  const before = sequence.pattern(1).lanes[0]
  await choose(id + 'laneA-target', key)
  await move(id + 'laneB-step24', 39)
  await move(id + 'laneB-low', -43)
  await move(id + 'trackDelay', 16)
  await choose(id + 'division', '8')
  read(id + 'automation').restore(true)
  await settle()
  const { on, lanes, division } = sequence.pattern(1)
  assert.ok(on)
  assert.equal(division, 8)
  assert.deepEqual(lanes[0], before)
  assert.equal(lanes[1].values[23], 39)
  assert.equal(lanes[1].low, -43)
  assert.equal(lanes[1].key, key)
  assert.equal(sequence.trackDelay(1), 16)
  const song = desk.documents.save()
  desk.documents.load(song)
  await settle()
  assert.equal(read(id + 'laneB-step24').value, 39)
  assert.equal(sequence.tempo, clock)
  assert.equal(desk.transport.playing, false)
})

test('Octopus sources and arms edit the underlying saved patch and follow history', async t => {
  const { p, desk, settle, rows, choose, move, read } = await explorer(t, p => p.addAudioTrack())
  const key = 'audioMix' + p.tracks.audio[0] + 'Pan'
  const id = 'modulation/octopus/'
  await choose(id + 'mix/A#lane', 'A')
  await choose(id + 'mix/B#lane', 'Manual')
  await move(id + 'mix/B#manual', 33)
  await move(id + 'mix/B#weight', 12.5)
  await choose(id + 'mix#mode', 'Multiply')
  await choose(id + 'arm1#destination', key)
  await choose(id + 'arm1#scale', 'Stairs')
  await move(id + 'arm1#steps', 11)
  assert.equal(p.settings.octopus.mix.sources[1].manual, 33)
  assert.equal(p.settings.octopus.mix.sources[1].weight, 12.5)
  assert.equal(p.settings.octopus.mix.mode, 'Multiply')
  assert.equal(p.settings.octopus.targets[0].steps, 11)
  assert.equal(read(id + 'destinations#' + key).studioKey, key)
  const song = desk.documents.save()
  const original = read(id + 'arm1#destination')
  await choose(id + 'arm1#destination', 'audioLimiterCeiling')
  assert.equal(p.settings.octopus.targets[0].key, 'audioLimiterCeiling')
  read(id + 'arm1#destination').restore(original.value, original.snapshot())
  await settle()
  assert.equal(p.settings.octopus.targets[0].steps, 11)
  await choose(id + 'arm1#destination', '')
  assert.equal(rows().has(id + 'destinations#' + key), false)
  assert.ok(desk.history.undo())
  await settle()
  assert.equal(read(id + 'arm1#destination').value, key)
  desk.documents.load(song)
  await settle()
  assert.equal(read(id + 'arm1#steps').value, 11)
  assert.equal(read(id + 'mix/B#manual').value, 33)
  await choose(id + 'mix/B#lane', '')
  await choose(id + 'mix/A#lane', '')
  assert.equal(p.settings.octopus.mix.sources.length, 0)
  assert.equal(p.settings.octopus.mix.mode, 'Multiply')
  await choose(id + 'mix/A#lane', 'direct')
  assert.equal(p.settings.octopus.mix, undefined)
  assert.equal(p.settings.octopus.targets[0].key, key)
  assert.equal(desk.desktop.isOpen('octopus'), false)
})
