// Desk integration, including keys from inside Lit shadow roots.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'
import { Sound } from './transport/sound-desk.mjs'

function mounted(t) {
  const { window, desk, api, errors } = musicDesk(t)
  const { project: p, sequence: s, shell, history: h } = desk
  const settle = async () => {
    await shell.updateComplete
    await new Promise(done => setTimeout(done))
    await shell.updateComplete
    assert.deepEqual(errors.map(e => e.message), [])
  }
  const event = (name, target, options = {}) => {
    const Kind = name.startsWith('key') ? window.KeyboardEvent : window.Event
    const e = new Kind(name, { bubbles: true, composed: true, cancelable: true, ...options })
    if (name.startsWith('pointer')) Object.defineProperty(e, 'pointerId', { value: 1 })
    target.dispatchEvent(e)
    return e.defaultPrevented
  }
  const key = (target, key, more) => event('keydown', target, { key, ...more })
  const app = async name => {
    await desk.launcher.open(name)
    await settle()
    return shell.shadowRoot.querySelector('music-' + name).shadowRoot
  }
  const search = async (root, value) => {
    const input = root.querySelector('search-field').shadowRoot.querySelector('input')
    input.value = value
    event('input', input)
    await settle()
    return input
  }
  return { window, desk, p, s, shell, h, api, settle, event, key, app, search }
}

test('the top keys, field shortcuts, held gestures and a searchable history on the same desk', async t => {
  const { s, p, shell, h, settle, event, key, app, search } = mounted(t)
  await settle()
  const buttons = shell.shadowRoot.querySelector('nav history-buttons').shadowRoot
  const button = label => buttons.querySelector('[label=' + label + ']').shadowRoot.querySelector('button')
  assert.equal(button('Undo').getAttribute('aria-disabled'), 'true')
  p.addMidiTrack()
  await settle()
  event('pointerdown', shell)
  for (const volume of [52, 62, 73]) {
    s.setChannel(1, { volume })
    await Promise.resolve()
  }
  event('pointerup', shell)
  await settle()
  assert.equal(h.size, 2)
  for (const pan of [20, 21, 22]) {
    key(shell, 'ArrowRight', { repeat: pan !== 20 })
    s.setChannel(1, { pan })
    await Promise.resolve()
  }
  event('keyup', shell, { key: 'ArrowRight' })
  await settle()
  assert.equal(h.size, 3)
  button('Undo').click()
  await settle()
  assert.equal(s.channel(1).pan, 64)
  button('Redo').click()
  assert.equal(s.channel(1).pan, 22)
  assert.ok(key(shell, 'z', { ctrlKey: true }))
  assert.ok(key(shell, 'Z', { metaKey: true, shiftKey: true }))
  assert.ok(key(shell, 'z', { metaKey: true }))
  assert.ok(key(shell, 'y', { ctrlKey: true }))
  assert.equal(s.channel(1).pan, 22)
  h.undo()
  s.renameChannel(1, 'Bass')
  await settle()
  assert.equal(h.children().get(2).length, 2)
  const view = await app('history')
  const sheet = view.querySelector('step-sheet').shadowRoot
  assert.equal(view.querySelector('step-timeline').shadowRoot.querySelectorAll('circle').length, 5)
  const input = await search(view, 'pan')
  assert.ok(!key(input, 'z', { ctrlKey: true }))
  assert.ok(!key(input, 'Z', { shiftKey: true, metaKey: true }))
  assert.equal(h.line.at, 4)
  assert.equal(sheet.querySelectorAll('tr[data-id]').length, 1)
  sheet.querySelector('tr[data-id="3"]').click()
  await settle()
  assert.equal(h.line.at, 3)
  assert.equal(s.channelName(1), '')
  assert.equal(s.channel(1).pan, 22)
  assert.match(view.querySelector('step-details').shadowRoot.textContent, /MIDI 1/)
})

test('the desk keeps both versions after repeated Undo and leaves appearance out of the song', async t => {
  const { desk, p, s, shell, h, window, key, settle, search } = mounted(t)
  await settle()
  const root = shell.shadowRoot
  const menu = root.querySelector('instrument-menu')
  window.HTMLElement.prototype.scrollTo = () => {}
  for (const [query, id] of [['undo', 'history'], ['branches', 'history'], ['UX settings', 'interface']]) {
    menu.filter(query)
    assert.ok(menu.results.ids.includes(id), query)
    assert.ok(!menu.extensions.some(item => item.id === id))
  }
  menu.filter('')
  const launch = async id => {
    root.querySelector('nav button[data-id="' + id + '"]').click()
    await settle()
    assert.equal(desk.desktop.active, id)
  }
  await launch('history')
  const view = root.querySelector('music-history').shadowRoot
  assert.equal(view.querySelector('music-dropdown'), null)
  const edit = action => {
    action()
    assert.ok(h.look())
    return h.line.at
  }
  const save = () => desk.documents.save()
  edit(() => p.addMidiTrack())
  edit(() => s.setChannel(1, { pan: 15 }))
  const first = edit(() => s.renameChannel(1, 'Keys'))
  const keys = save()
  h.undo()
  h.undo()
  edit(() => s.setChannel(1, { pan: 75 }))
  const second = edit(() => s.renameChannel(1, 'Lead'))
  const lead = save()
  const input = await search(view, 'Lead')
  const picker = view.querySelector('music-dropdown')
  const field = picker.shadowRoot.querySelector('.field')
  field.click()
  await settle()
  const rows = picker.shadowRoot.querySelectorAll('[role=option]')
  assert.deepEqual(Array.from(rows, row => row.dataset.id), [String(first), String(second)])
  rows[0].click()
  await settle()
  assert.equal(input.value, '')
  assert.ok(save() === keys)
  h.undo()
  h.undo()
  await settle()
  assert.equal(picker.value, '')
  assert.equal(picker.text, 'Go to branch')
  h.redo()
  h.redo()
  await settle()
  assert.ok(save() === keys)
  key(field, 'ArrowDown')
  await settle()
  assert.ok(save() === lead)
  await launch('interface')
  const panel = root.querySelector('interface-studio')
  panel.dispatchEvent(new window.CustomEvent('tune', { detail: { glassOpacity: 81 } }))
  await settle()
  assert.equal(shell.style.getPropertyValue('--opacity'), '0.81')
  assert.equal(h.size, second)
  assert.equal(h.line.at, second)
  assert.ok(save() === lead)
  h.go(first)
  await settle()
  assert.equal(panel.settings.glassOpacity, 81)
  assert.ok(save() === keys)
})

test('Explorer edits the playing track and its effect, searches dials, opens devices and follows Undo', async t => {
  const { api, desk, p, s, h, app, search, settle, event, key, window } = mounted(t)
  p.addMidiTrack()
  p.addMidiTrack()
  api.addDevice(p, 1, 'wf33')
  const pitch = api.addDevice(p, 1, 'chain:pitch')
  const bus = p.tracks.audio[0]
  api.addStripDevice(p, bus, 'strip:EQ')
  const view = await app('explorer')
  const tree = view.querySelector('tree-view')
  const rows = () => [...tree.shadowRoot.querySelectorAll('[role=treeitem]')]
  const row = id => rows().find(item => item.dataset.id === id)
  const click = async id => {
    row(id).querySelector('.row').click()
    await settle()
  }
  const heading = () => view.querySelector('h3')?.textContent
  assert.deepEqual(rows().slice(0, 4).map(r => r.dataset.id), ['1', '1/1:px', '1/' + pitch, '1/1:wf33'])
  assert.equal(rows().filter(r => r.dataset.id.endsWith(':EQ')).length, 1)
  assert.ok(row('TapeA') && row('TapeB') && row('Master'))
  await click('1')
  const name = view.querySelector('mixer-channel-name').shadowRoot.querySelector('input')
  const prior = h.size
  name.focus()
  for (const letter of 'Bass') {
    name.value += letter
    event('input', name)
    await Promise.resolve()
  }
  assert.equal(key(name, 'z', { ctrlKey: true }), false)
  key(name, 'Enter')
  await settle()
  assert.equal(h.size, prior + 1)
  assert.equal(s.channelName(1), 'Bass')
  view.querySelector('[aria-label=Mute]').click()
  await settle()
  assert.ok(s.channel(1).mute)
  assert.match(row('1').querySelector('.row').textContent, /Muted/)
  await click('1/' + pitch)
  view.querySelector('[aria-label=Power]').click()
  await settle()
  assert.match(row('1/' + pitch).textContent, /Off/)
  await search(view, 'bass pitch')
  assert.equal(heading(), 'Transpose · Pitch')
  const dial = view.querySelector('input[type=range]')
  dial.value = '7'
  event('input', dial)
  await settle()
  assert.equal(s.chain(1).values.semitones, 7)
  assert.ok(h.undo())
  await settle()
  assert.equal(view.querySelector('input[type=range]').value, '0')
  await search(view, 'brightness')
  assert.equal(view.querySelector('setting-row').field, 'audioWf33Bright')
  const setting = view.querySelector('setting-row')
  setting.dispatchEvent(new window.CustomEvent('tune', { bubbles: true, composed: true, detail: { audioWf33Bright: 37 } }))
  await settle()
  assert.equal(p.settings.audioWf33Bright, 37)
  await search(view, '')
  await click(bus + '/strip:' + bus + ':EQ')
  const field = view.querySelector('setting-row')
  assert.ok(field.field.includes(bus))
  await click('1/' + pitch)
  key(row('1/' + pitch), 'Enter')
  event('keyup', row('1/' + pitch), { key: 'Enter' })
  await settle()
  const opened = desk.windows.idOf(1, pitch)
  assert.ok(desk.desktop.isOpen(opened))
  assert.ok(h.undo())
  await settle()
  assert.equal(desk.windows.idOf(1, pitch), opened, 'the device keeps its window')
  assert.ok(desk.desktop.isOpen('explorer'))
  row('2').querySelector('.row').dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true }))
  await settle()
  assert.ok(desk.desktop.isOpen('midi'))
  assert.equal(s.selectedChannel, 2)
  p.removeMidiTrack(1)
  await settle()
  assert.ok(!row('1'))
  assert.ok(!desk.desktop.isOpen(opened))
})

test('Explorer follows linked Avenue faders and labels the return holding them', async t => {
  const { api, p, h, app, search, settle, event } = mounted(t)
  const view = await app('explorer')
  api.addStripDevice(p, 'TapeA', 'strip:Avenue')
  await settle()
  assert.equal(h.step(h.line.at).track, 'Return A')
  await search(view, 'avenue Lfader')
  const fader = view.querySelector('input[type=range]')
  fader.value = '-3'
  event('input', fader)
  await settle()
  const unit = () => p.settings.avenue.TapeA.patch
  assert.equal(unit().Lfader, -3)
  assert.equal(unit().Rfader, -3)
  assert.ok(h.undo())
  assert.equal(unit().Lfader, 0)
  assert.equal(unit().Rfader, 0)
})

test('Explorer keeps Avenue polarity independent and displays the shared stereo detector', async t => {
  const { api, p, app, search, settle, window } = mounted(t)
  const view = await app('explorer')
  api.addStripDevice(p, 'TapeA', 'strip:Avenue')
  const settings = api.stripDevices(p, 'TapeA').find(d => d.entry.key === 'strip:Avenue').settings
  settings.write({ InputLink: 1, LimiterMode: 0, Lratio: 64, Rratio: 20, Lrecovery: 4, Rrecovery: 1 })
  await settle()
  await search(view, 'avenue Lpole')
  const pole = view.querySelector('music-dropdown')
  pole.dispatchEvent(new window.CustomEvent('drop-choose', { detail: '1' }))
  await settle()
  assert.equal(settings.read().Lpole, 1)
  assert.equal(settings.read().Rpole, 0)
  for (const [key, value] of [['Rratio', '64'], ['Rrecovery', '4']]) {
    await search(view, 'avenue ' + key)
    assert.equal(view.querySelector('input[type=range]').value, value)
  }
  settings.write({ LimiterMode: 1 })
  await settle()
  assert.equal(view.querySelector('input[type=range]').value, '1')
})

test('with MIDI Mixer closed, device folds and the chain window survive travel', async t => {
  const { desk, api, p, h, window, shell, settle } = mounted(t)
  p.addMidiTrack()
  api.addDevice(p, 1, 'chain:pitch')
  await settle()
  await desk.windows.open(1)
  await settle()
  const chain = shell.shadowRoot.querySelector('music-track-chain')
  const row = id => chain.shadowRoot.querySelector('rack-device[data-device=' + id + ']')
  assert.ok(!desk.desktop.isOpen('midi'))
  row('pitch').dispatchEvent(new window.CustomEvent('fold-device', { detail: true }))
  await settle()
  assert.ok(row('pitch').folded)
  const turn = h.line.at
  api.addDevice(p, 1, 'chain:velocity')
  await settle()
  assert.ok(h.go(turn))
  await settle()
  assert.equal(row('velocity'), null)
  assert.ok(row('pitch').folded)
  assert.ok(h.redo())
  await settle()
  assert.ok(chain.isConnected)
  assert.ok(row('velocity') && row('pitch').folded)
  assert.ok(!desk.desktop.isOpen('midi'))
})

test('saving user presets stays outside history and loading one makes a named step', async t => {
  const { api, p, h, s, settle } = mounted(t)
  p.addMidiTrack()
  api.addDevice(p, 1, 'chain:pitch')
  await settle()
  const source = api.programSource(api.trackDevices(p, 1).find(d => d.entry.key === 'chain:pitch'))
  const size = h.size
  const program = source.save('My octave')
  source.rename(program.id, 'Mine')
  await settle()
  assert.equal(h.size, size)
  source.load(source.list().find(item => item.name === 'Fifth up').id)
  await settle()
  assert.equal(h.size, size + 1)
  assert.match(h.step(h.line.at).name, /Fifth up/)
  assert.equal(s.chain(1).values.semitones, 7)
  assert.ok(h.undo())
  assert.equal(s.chain(1).values.semitones, 0)
  assert.ok(source.list().some(item => item.name === 'Mine'))
})

test('only Duet has buttons to open files, also in a view that nobody sees', t => {
  const { window, api } = mounted(t)
  for (const [deck, files] of [[api.createClipDeck(), 4], [new api.MusicProject().clips, 0]]) {
    const view = window.document.createElement('div')
    const strips = api.mountClips(view, deck)
    // Duet opens one audio file and one EQ file for each of its two tracks.
    assert.equal(view.querySelectorAll('input[type=file]').length, files)
    assert.equal(view.querySelectorAll('.pick,.load').length, files)
    strips.close()
  }
})

test('internal prints and Clear travel without putting audio in the song', async t => {
  const { desk, h, settle } = mounted(t)
  const strip = desk.mixer.tracks[0]
  const file = desk.documents.save()
  const a = new Sound({ length: 1200 }), b = new Sound({ length: 2200 })
  strip.print('First', a)
  await settle()
  const first = h.line.at
  assert.ok(first)
  strip.print('Second', b)
  await settle()
  assert.ok(strip.clearPrint())
  await settle()
  assert.equal(strip.loaded, false)
  assert.ok(h.undo())
  assert.equal(desk.project.clips.takes()[0].buffer, b)
  assert.ok(h.go(first))
  assert.equal(desk.project.clips.takes()[0].buffer, a)
  assert.ok(h.go(0))
  assert.equal(strip.loaded, false)
  strip.set({ level: 21 })
  await settle()
  strip.set({ pan: -30 })
  await settle()
  strip.undo()
  await settle()
  const local = h.line.at
  assert.equal(strip.state.pan, 0)
  assert.ok(h.undo())
  assert.equal(strip.state.pan, -30)
  strip.undo()
  await settle()
  assert.equal(strip.state.pan, 0)
  assert.ok(h.go(local))
  strip.redo()
  await settle()
  assert.equal(strip.state.pan, -30)
  assert.equal(strip.state.level, 21)
  assert.ok(file === desk.documents.save())
})

test('Explorer and History follow a Constellation effect from the instrument to Return A and Main', async t => {
  const { api, desk, p, h, app, search, settle, event } = mounted(t)
  const view = await app('explorer')
  const key = 'constellation:bentreed'
  p.addMidiTrack()
  api.addDevice(p, 1, 'wf33')
  await settle()
  api.addDevice(p, 1, key)
  await settle()
  const row = () => h.step(h.line.at)
  assert.match(row().name, /Add Bent Reed Saloon/)
  const bus = p.audioTo(1)
  const tree = view.querySelector('tree-view')
  const places = () => [...tree.shadowRoot.querySelectorAll('[role=treeitem]')]
    .map(r => r.dataset.id).filter(id => id.endsWith('/' + key))
  assert.deepEqual(places(), [bus + '/' + key])
  api.addStripDevice(p, 'TapeA', key)
  await settle()
  assert.match(row().name, /Move Bent Reed Saloon/)
  assert.equal(row().track, 'Return A')
  await search(view, 'Bent Reed Saloon Drive')
  const dial = view.querySelector('input[type=range]')
  dial.value = '13'
  event('input', dial)
  await settle()
  assert.equal(p.constellation.bentreed.patch.drive, 13)
  assert.equal(row().track, 'Return A')
  assert.match(row().name, /Drive/)
  api.addStripDevice(p, 'Master', key)
  await settle()
  assert.equal(row().track, 'Main')
  assert.equal(p.constellation.bentreed.patch.drive, 13)
  assert.ok(h.undo())
  await settle()
  assert.equal(p.constellation.bentreed.strip, 'TapeA')
  assert.ok(!desk.desktop.isOpen('midi'))
  await desk.launcher.open('constellation-bentreed')
  await settle()
  assert.ok(desk.desktop.isOpen(desk.windows.idOf('TapeA', key)))
  assert.ok(!desk.desktop.apps.some(a => a.id.startsWith('constellation-')))
})

test('Explorer lists an effect once, on the strip that holds it', async t => {
  const { api, desk, p, h, app, settle, search } = mounted(t)
  const view = await app('explorer')
  const uid = 'constellation:bentreed'
  p.addMidiTrack()
  api.addDevice(p, 1, 'chain:onewave')
  await settle()
  api.addDevice(p, 1, uid)
  await settle()
  const strip = p.audioTo(1)
  await search(view, 'Bent Reed Saloon')
  const places = () => [...view.querySelector('tree-view').shadowRoot.querySelectorAll('[role=treeitem]')]
    .map(row => row.dataset.id).filter(id => id.endsWith('/' + uid))
  assert.deepEqual(places(), [strip + '/' + uid])
  assert.equal(h.step(h.line.at).name, 'Add Bent Reed Saloon')
  api.addStripDevice(p, 'Master', uid)
  await settle()
  assert.deepEqual(places(), ['Master/' + uid])
  assert.ok(!desk.desktop.isOpen('midi'))
})
