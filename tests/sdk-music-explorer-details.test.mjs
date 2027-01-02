// Exercise the real inspector on the mounted desk. Reading, following and
// browsing must work while the owner windows stay closed and the transport is stopped.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'

async function mounted(t, arrange) {
  const { api, window, desk, errors } = musicDesk(t)
  window.Element.prototype.checkVisibility ??= function () { return this.isConnected }
  arrange(desk.project, api, desk)
  await desk.launcher.open('explorer')
  const settle = async () => {
    await desk.shell.updateComplete
    await new Promise(done => setTimeout(done))
    await desk.shell.updateComplete
    assert.deepEqual(errors.map(e => e.message), [])
  }
  await settle()
  const view = desk.shell.shadowRoot.querySelector('music-explorer').shadowRoot
  const details = () => view.querySelector('.song-details')
  const tree = view.querySelector('tree-view')
  async function search(text) {
    const input = view.querySelector('search-field').shadowRoot.querySelector('input')
    input.value = text
    input.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
    await settle()
    assert.ok(details(), text)
  }
  async function follow(id) {
    const link = Array.from(details().querySelectorAll('[data-follow]')).find(item => item.dataset.follow === id)
    assert.ok(link, id)
    link.click()
    await settle()
    assert.equal(tree.selected, id)
    assert.equal(details().dataset.control, id)
    assert.ok(!desk.desktop.isOpen('midi'))
    assert.equal(desk.transport.playing, false)
  }
  return { desk, view, details, settle, search, follow }
}

test('Explorer compares a held MIDI value with the song, the loaded track and the default', async t => {
  const { desk, details, settle, search, follow } = await mounted(t, (p, _, desk) => {
    p.addMidiTrack()
    p.addMidiTrack()
    p.sequence.setChannel(2, { volume: 81 })
    const song = desk.documents.save()
    p.sequence.setChannel(2, { volume: 42 })
    desk.documents.load(song)
    desk.controls.devices.editBindings([{ action: 'set', source: 'midi:1:1:cc74', target: '-@midi2.volume' }])
  })
  await search('MIDI 2 volume')
  const s = desk.sequence
  s.setChannel(2, { volume: 64 })
  s.hold([{ channel: 2, field: 'volume', value: 20 }])
  await settle()
  const value = kind => details().querySelector('[data-value="' + kind + '"]').textContent.trim()
  assert.equal(value('song'), '64')
  assert.equal(value('origin'), '81')
  assert.equal(value('default'), '100')
  assert.equal(details().querySelector('music-live-reading').shadowRoot.textContent.trim(), '20')
  assert.match(details().querySelector('music-controller-reading').shadowRoot.textContent, /CC 74/)
  assert.ok(!details().querySelector('[aria-label^="Open "]'))
  s.hold([])
  await settle()
  details().querySelector('.restore').click()
  await settle()
  assert.equal(s.channel(2, false).volume, 81)
  assert.equal(s.channel(1, false).volume, 100)
  const saved = desk.documents.save()
  await follow('2#pan')
  assert.equal(desk.documents.save(), saved)
})

test('Explorer follows source, destination and siblings, and restores just the selected automation', async t => {
  const { desk, view, details, settle, search, follow } = await mounted(t, p => p.addAudioTrack())
  const p = desk.project
  const field = 'audioMixFallsPan'
  const address = 'Falls#' + field
  await search('Audio 1 pan')
  const first = p.settings[field]
  p.route({ key: field, bit: 1, amount: .35 })
  p.route({ key: field, bit: 16, lane: 0, amount: -.4 })
  p.bypassedApps = ['sensor']
  p.tune({ depthB: 31 })
  await settle()
  const saved = desk.documents.save()
  assert.match(details().textContent, /LFO A.*35%/s)
  assert.match(details().textContent, /Sidechain \(bypassed\).*Mixer level.*-40%/s)
  const edit = details().querySelector('[aria-label="Edit LFO A amount and range"]')
  edit.click()
  await settle()
  const slider = view.querySelector('.controls setting-row').shadowRoot.querySelector('flow-slider')
  assert.ok(slider.shadowRoot.querySelector('route-amount'))
  slider.shadowRoot.querySelector('[aria-label="Close amount"]').click()
  await settle()
  const lane = 'modulation/lfo/A#' + (p.settings.syncA ? 'divisionA' : 'rateA')
  await follow(lane)
  await follow(address)
  await follow('modulation/sensor#chainDepth')
  await follow(address)
  assert.equal(desk.documents.save(), saved)
  for (const id of ['sensor', 'lfo', 'mixer']) assert.ok(!desk.desktop.isOpen(id))
  const restore = details().querySelector('.restore')
  assert.match(restore.textContent, /automation/)
  restore.click()
  await settle()
  assert.ok(!p.settings.routes[field])
  assert.equal(p.settings[field], first)
  assert.equal(p.settings.depthB, 31)
  assert.equal(p.bypassedApps[0], 'sensor')
  assert.ok(desk.history.undo())
  await settle()
  assert.equal(p.settings.routes[field], 17)
  assert.equal(p.settings.routeAmounts[field][16], -.4)
})

test('The PX lane link stays on the assigned track and returns to the exact audio dial', async t => {
  const { desk, details, search, follow } = await mounted(t, (p, api) => {
    p.addAudioTrack()
    for (const n of [1, 2]) {
      p.addMidiTrack()
      p.sequence.setGenerator(n, { active: null, patches: {}, px: true })
    }
    const pattern = p.sequence.pattern(2)
    pattern.on = true
    Object.assign(pattern.lanes[0], { key: 'audioMixFallsPan', low: -22, high: 35 })
    p.sequence.setPattern(2, pattern)
  })
  const saved = desk.documents.save()
  await search('Audio 1 pan')
  assert.match(details().textContent, /MIDI 2 · PX19Lite A/)
  await follow('2/2:px#laneA-target')
  await follow('Falls#audioMixFallsPan')
  assert.equal(desk.documents.save(), saved)
})

test('Constellation links lead to the connected output and receiver, including on a bypassed module', async t => {
  let sender, receiver
  const { desk, details, search, follow } = await mounted(t, (p, api) => {
    p.addMidiTrack()
    p.addMidiTrack()
    receiver = api.addDevice(p, 1, 'constellation:foreverfalls')
    sender = api.addDevice(p, 2, 'constellation:eddyfield')
    const mod = p.constellation.eddyfield
    const destinations = [...mod.destinations]
    destinations[0] = 'foreverfalls/rate'
    p.setConstellation({ ...p.constellation, eddyfield: { ...mod, destinations } })
    api.trackDevices(p, 2).find(d => d.uid === sender).setBypassed(true)
  })
  const saved = desk.documents.save()
  await search('MIDI 2 output-1')
  await follow('1/' + receiver + '#rate')
  assert.match(details().textContent, /bypassed.*Output 1/s)
  await follow('2/' + sender + '#output-1')
  assert.equal(desk.documents.save(), saved)
})

test('An Octopus destination leads to its own arm and source without changing either arm', async t => {
  const { desk, details, search, follow } = await mounted(t, p => {
    p.addAudioTrack()
    p.addAudioTrack()
    const targets = ['audioMixFallsPan', 'audioMixFieldPan'].map(key => ({
      key, low: -50, high: 50, at: 50, home: 0, curve: 1,
    }))
    p.tune({ octopus: { source: 'octopusInput', targets } })
  })
  const before = desk.documents.save()
  await search('Audio 1 pan')
  await follow('modulation/octopus/arm1#destination')
  assert.ok(!details().querySelector('[data-follow="Field#audioMixFieldPan"]'))
  await follow('modulation/octopus#octopusInput')
  await follow('Falls#audioMixFallsPan')
  assert.ok(!desk.desktop.isOpen('octopus'))
  assert.equal(desk.documents.save(), before)
})

test('A muted Octopus mix input still leads to its own LFO and back to the assigned arm’s destination', async t => {
  const { desk, details, search, follow } = await mounted(t, p => {
    p.addAudioTrack()
    const targets = [{ key: 'audioMixFallsPan', low: -50, high: 50, at: 50, home: 0, curve: 1 }]
    const sources = ['Manual', 'B'].map(lane => ({
      lane, weight: 75, mute: lane === 'B', attack: 0, release: 0, manual: 50,
    }))
    const mix = { mode: 'Mix', solo: -1, bypass: false, sources }
    p.tune({ octopus: { source: 'octopusInput', targets, mix } })
  })
  const saved = desk.documents.save()
  await search('Audio 1 pan')
  await follow('modulation/octopus/arm1#destination')
  await follow('modulation/octopus/mix#mode')
  await follow('modulation/octopus/mix/B#lane')
  assert.match(details().textContent, /This input is muted/)
  await follow('modulation/lfo/B#' + (desk.project.settings.syncB ? 'divisionB' : 'rateB'))
  await follow('Falls#audioMixFallsPan')
  assert.equal(desk.documents.save(), saved)
})
