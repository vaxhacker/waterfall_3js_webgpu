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

test('Explorer opens directly beside History and remains searchable in Apps', async t => {
  const { desk, shell, settle, window } = mounted(t)
  await settle()
  const root = shell.shadowRoot
  const folder = root.querySelector('nav button[data-id=explorer]')
  assert.equal(folder.getAttribute('aria-label'), 'Explorer')
  assert.equal(folder.querySelector('span').textContent, 'Explorer')
  assert.equal(folder.previousElementSibling.dataset.id, 'history')
  folder.click()
  await settle()
  assert.equal(desk.desktop.active, 'explorer')
  assert.ok(root.querySelector('music-explorer'))
  const menu = root.querySelector('instrument-menu')
  window.HTMLElement.prototype.scrollTo = () => {}
  menu.filter('explorer')
  assert.deepEqual(Array.from(menu.extraApps, item => item.id), ['explorer'])
})

async function sampler(t, id) {
  const all = mounted(t)
  const { desk, p, s, api, app, search, event, settle } = all
  p.addMidiTrack()
  const uid = api.addDevice(p, 1, 'chain:' + id)
  const device = () => api.trackDevices(p, 1).find(d => d.uid === uid)
  const read = () => s.chain(1).patches[id]
  const view = await app('explorer')
  const find = async query => {
    await search(view, device().entry.title + ' ' + query)
    return view.querySelector('.controls input, .controls music-dropdown')
  }
  const move = (input, value) => {
    input.valueAsNumber = value
    event('input', input)
    return input.valueAsNumber
  }
  const panel = async () => {
    await desk.windows.open(1, uid)
    await settle()
    const chain = [...desk.shell.shadowRoot.querySelectorAll('music-track-chain')].find(el => el.only === uid)
    const face = chain.shadowRoot.querySelector(id === 'onewave' ? 'music-one-wave' : 'legowelt-drum')
    await face.updateComplete
    return face.shadowRoot
  }
  const edit = async (query, value) => {
    const input = await find(query)
    assert.ok(input, query)
    if (input.matches('music-dropdown')) {
      input.shadowRoot.querySelector('.field').click()
      await settle()
      input.shadowRoot.querySelector('[data-id="' + value + '"]').click()
    } else move(input, value)
    await settle()
  }
  assert.ok(!desk.desktop.isOpen('midi'))
  return { ...all, device, find, read, edit, panel, move, view }
}

test('Explorer restores a clamped One Wave thumb and ignores the last input after removal', async t => {
  const { view, device, read, move, settle, p, api } = await sampler(t, 'onewave')
  view.querySelector('tree-view').shadowRoot.querySelector(`[data-id="1/${device().uid}"] .row`).click()
  await settle()
  const start = view.querySelector('input[aria-label="Start"]')
  const end = view.querySelector('input[aria-label="End"]')
  move(start, 99)
  assert.equal(move(end, 50), 100)
  move(start, 0)
  await settle()
  assert.ok(end.isConnected)
  assert.deepEqual([read().start, read().end, start.valueAsNumber, end.valueAsNumber], [0, 100, 0, 100])
  assert.equal(end.closest('label').querySelector('output').textContent, '100')
  assert.equal(end.getAttribute('aria-valuetext').trim(), '100')
  device().remove()
  assert.ok(start.isConnected)
  move(start, 30)
  await settle()
  assert.equal(device(), undefined)
  assert.equal(start.isConnected, false)
  p.removeMidiTrack(1)
  const track = p.addMidiTrack()
  assert.equal(track, 1)
  api.addDevice(p, track, 'chain:onewave')
  move(start, 45)
  await settle()
  assert.equal(read().start, 0)
})

for (const [id, name] of [['onewave', 'One Wave'], ['legowelt', 'DRUMWELT']]) {
  test(`${name} window keeps paired edits from its own sliders and Explorer before redraw`, async t => {
    const { panel, move, read, find, settle, desk, device } = await sampler(t, id)
    const wave = id === 'onewave'
    if (wave) device().settings.write({ mode: 1, root: 51, tune: 23, bendRange: 24 })
    const root = await panel()
    const field = label => root.querySelector(`input[aria-label="${label}"]`)
    const patch = read()
    const pair = (a, b, lo, hi) => {
      // One Wave resolves crossed pairs by moving Start, DRUMWELT by moving End.
      if (wave) {
        move(a, lo)
        move(b, hi)
      } else {
        move(b, hi)
        move(a, lo)
      }
    }
    const start = field('Start'), end = field('End')
    pair(start, end, 20, 70)
    await settle()
    assert.deepEqual([start.valueAsNumber, end.valueAsNumber, +start.max, +end.min], [20, 70, 69, 21])
    const other = await find(wave ? 'Start' : 'p0.end')
    pair(wave ? other : start, wave ? end : other, 25, 60)
    await settle()
    assert.deepEqual([start.valueAsNumber, end.valueAsNumber], [25, 60])
    if (!wave) {
      Array.from(root.querySelectorAll('nav button')).find(b => b.textContent.startsWith('Loop')).click()
      await settle()
    }
    pair(field('Loop start'), field('Loop end'), 15, 45)
    await settle()
    const prefix = wave ? '' : 'p0.'
    assert.deepEqual({ ...read() }, {
      ...patch, [prefix + 'start']: 25, [prefix + 'end']: 60,
      [prefix + 'loopStart']: 15, [prefix + 'loopEnd']: 45,
    })
    assert.ok(!desk.desktop.isOpen('midi'))
  })
}

test('DRUMWELT marker edits respect adjacent moves and a reduced slice count before redraw', async t => {
  const { api, p, window, device, panel, move, key, read, settle, desk } = await sampler(t, 'legowelt')
  device().settings.write({ 'p0.chop': 4, 'p0.slice': 3, 'p0.pick': 2 })
  const root = await panel()
  Array.from(root.querySelectorAll('nav button')).find(b => b.textContent.startsWith('Chop')).click()
  await settle()
  const controls = api.deviceControls(p, device())
  const slider = field => {
    const host = window.document.createElement('div')
    api.render(controls.find(c => c.key === 'p0.' + field).view(), host)
    return host.querySelector('input')
  }
  const marker = n => root.querySelector(`[aria-label="Slice boundary ${n}"]`)
  const cuts = () => [read()['p0.cut1'], read()['p0.cut2'], read()['p0.cut3']]
  move(slider('cut2'), 30)
  assert.equal(move(slider('cut1'), 45), 29)
  assert.deepEqual(cuts(), [29, 30, 0])
  key(marker(2), 'ArrowRight')
  key(marker(2), 'ArrowRight')
  key(marker(1), 'End')
  await settle()
  assert.deepEqual(cuts(), [31, 32, 0])
  assert.equal(marker(1).getAttribute('aria-valuemax'), '31')
  const file = desk.documents.save()
  move(slider('chop'), 2)
  move(slider('cut3'), 77)
  key(marker(3), 'End')
  move(slider('slice'), 4)
  await settle()
  assert.deepEqual(cuts(), [0, 0, 0])
  assert.deepEqual([read()['p0.chop'], read()['p0.slice'], read()['p0.pick']], [2, 2, 0])
  desk.documents.load(file)
  assert.deepEqual(cuts(), [31, 32, 0])
})

test('Explorer recalibrates a One Wave tone in one edit and keeps paired edges in range', async t => {
  const { p, s, h, api, desk, edit, find, read, settle } = await sampler(t, 'onewave')
  p.addMidiTrack()
  api.addDevice(p, 2, 'chain:onewave')
  const other = s.chain(2)
  s.editChain(1, { configure: 'onewave', patch: { root: 51, tune: 23, linkStart: 1, bendRange: 24 } })
  await settle()
  assert.equal(await find('Bend range'), null)
  const before = desk.documents.save()
  await edit('Tone', 6)
  const tuning = () => [read().tone, read().root, read().tune]
  assert.deepEqual(tuning(), [6, 60, 0])
  assert.ok(h.undo())
  assert.equal(desk.documents.save(), before)
  assert.ok(h.redo())
  await settle()
  await edit('Tone', 1)
  assert.deepEqual(tuning(), [1, 48, 0])
  await edit('Start', 80.1)
  await edit('End', 20)
  assert.equal((await find('Loop start')).value, '0')
  await edit('Loop start', 0)
  await edit('Loop end', 5)
  assert.deepEqual([read().loopStart, read().loopEnd, read().linkStart], [3, 5, 1])
  await edit('Loop end', 68)
  await edit('Loop start', 90)
  await edit('Loop end', 12)
  assert.deepEqual([read().start, read().end, read().loopStart, read().loopEnd, read().linkStart],
    [80.1, 81.1, 66, 68, 0])
  assert.deepEqual(s.chain(2), other)
  desk.documents.load(before)
  assert.deepEqual(tuning(), [0, 51, 23])
  assert.equal(read().bendRange, 24)
  s.editChain(1, { configure: 'onewave', patch: { start: 80, end: 20 } })
  await settle()
  assert.equal((await find('Start')).value, '19')
  await edit('End', 100)
  assert.deepEqual([read().start, read().end], [19, 100])
  assert.deepEqual(tuning(), [0, 51, 23])
})

test('Explorer loads a complete DRUMWELT kit and recalls the same choke groups and edits', async t => {
  const { h, api, desk, device, read, find, edit, settle } = await sampler(t, 'legowelt')
  const source = () => api.programSource(device())
  const before = read()
  await edit('Kit', 6)
  const kit = device().settings.factory.find(row => row.name === 'FM Toybox')
  assert.deepEqual(read(), kit.patch)
  assert.equal(source().current().id, 'factory:FM Toybox')
  assert.deepEqual([read()['p4.group'], read()['p5.group']], [0, 0])
  assert.ok(h.undo())
  assert.deepEqual(read(), before)
  assert.ok(h.redo())
  await settle()
  await edit('p0.start', 80)
  await edit('p0.end', 20)
  await edit('p0.loopEnd', 33.17)
  await edit('p0.loopStart', 90)
  assert.deepEqual([read()['p0.loopStart'], read()['p0.loopEnd']], [31.17, 33.17])
  await edit('p0.chop', 4)
  await edit('p0.cut1', 72)
  assert.equal(read()['p0.cut1'], 49)
  await edit('p0.pick', 2)
  await edit('p0.slice', 4)
  assert.equal(read()['p0.pick'], 0)
  await edit('p0.chop', 2)
  const saved = read()
  assert.deepEqual([saved['p0.start'], saved['p0.end'], saved['p0.slice'], saved['p0.cut1']], [80, 81, 2, 0])
  assert.equal((await find('p0.slice')).max, '2')
  const preset = source().save('Trimmed')
  const file = desk.documents.save()
  await edit('Kit', 6)
  assert.deepEqual(read(), kit.patch)
  source().load(preset.id)
  assert.deepEqual(read(), saved)
  source().load('factory:Default')
  desk.documents.load(file)
  assert.deepEqual(read(), saved)
})

test('Explorer leaves unavailable DRUMWELT settings out and preserves old values until an edit', async t => {
  const { desk, find, read, edit, device, settle } = await sampler(t, 'legowelt')
  device().settings.write({ 'p15.route6Target': 2, 'p15.unison': 5, 'p15.start': 80, 'p15.end': 20 })
  await settle()
  const before = desk.documents.save()
  for (const key of ['p0.detune', 'p8.width', 'p15.unison', 'Bend range']) assert.equal(await find(key), null)
  const target = await find('p15.route6Target')
  assert.match(target.text, /unavailable/)
  target.shadowRoot.querySelector('.field').click()
  await settle()
  assert.equal(target.shadowRoot.querySelector('[data-id="2"]'), null)
  target.shadowRoot.querySelector('[data-id="5"]').click()
  await settle()
  assert.equal(read()['p15.route6Target'], 5)
  assert.equal(read()['p15.unison'], 5)
  assert.ok(desk.history.undo())
  assert.equal(desk.documents.save(), before)
  await edit('p15.start', 10)
  assert.deepEqual([read()['p15.start'], read()['p15.end']], [10, 81])
  await edit('p15.warpTarget', 56.4)
  assert.equal(read()['p15.warpTarget'], 56.4)
})

test('Fossil Record Co. names the actual DRUMWELT hits at their saved menu positions', async t => {
  const { api, p, desk, shell, settle } = mounted(t)
  p.addMidiTrack()
  const uid = api.addDevice(p, 1, 'constellation:tracefossil')
  await desk.windows.open(1, uid)
  await settle()
  const menus = root => [
    ...root.querySelectorAll('music-dropdown'),
    ...[...root.querySelectorAll('*')].filter(el => el.shadowRoot).flatMap(el => menus(el.shadowRoot)),
  ]
  const picker = menus(shell.shadowRoot).find(el => el.label === 'Waveform')
  picker.shadowRoot.querySelector('.field').click()
  await settle()
  const name = index => picker.shadowRoot.querySelector('[data-id="' + index + '"]').getAttribute('aria-label')
  assert.deepEqual([22, 23, 24].map(name), ['FM Toybox · Solid bass', 'FM Toybox · Blip one', 'FM Toybox · Blocks'])
})

test('Before and After in History use the names of the desk, never the addresses of the song file', async t => {
  const { window, api, p, s, h, settle, app } = mounted(t)
  await settle()
  // The sequence takes only plain objects of its own page.
  const plain = fields => Object.assign(new window.Object(), fields)
  const listening = () => plain({ ...s.routing(2), feed: plain({ source: 1, stage: 'post', onStrip: true }) })
  const find = (n, key) => api.trackDevices(p, n).find(({ entry }) => entry.key === key)
  const expected = [
    [() => p.addMidiTrack(), 'Add MIDI 1', '', 'MIDI 1'],
    // One Wave also opens the strip "Falls", and Belfry the strip "Field".
    [() => api.addDevice(p, 1, 'chain:onewave'), 'Add One Wave', '', 'One Wave'],
    [() => api.addDevice(p, 1, 'chain:pitch'), 'Add Transpose', '', 'Transpose'],
    [() => find(1, 'chain:pitch').setBypassed(true), 'Transpose · Power', 'On', 'Off'],
    [() => find(1, 'chain:pitch').setBypassed(false), 'Transpose · Power', 'Off', 'On'],
    [() => api.addDevice(p, 1, 'generator:meander'), 'Add Meander', '', 'Meander'],
    [() => find(1, 'generator:meander').setBypassed(true), 'Meander · Power', 'On', 'Off'],
    [() => p.addMidiTrack(), 'Add MIDI 2', '', 'MIDI 2'],
    [() => api.addDevice(p, 2, 'studio:bells'), 'Add Belfry', '', 'Belfry'],
    [() => s.renameChannel(1, 'Keys'), 'Rename MIDI 1', '', 'Keys'],
    [() => s.setRouting(2, listening()), 'MIDI From', 'No Input', 'PX 01 · Post FX'],
    [() => p.routeAudio(1, 'Field'), 'Audio To', 'Audio 1', 'Audio 2'],
    [() => p.routeAudio(1, 'off'), 'Audio To', 'Audio 2', 'No Output'],
    [() => p.addAudioTrack(), 'Add Audio 3', '', 'Audio 3'],
    [() => p.listenTo('Birds', 'Field'), 'Audio From', 'No Input', 'Audio 2 · Post FX'],
    [() => p.routeStrip('Falls', 'Birds'), 'Audio To', 'Main', 'Audio 3'],
    [() => p.setReturnMode('A', 'pre'), 'Send mode', 'Post', 'Pre'],
    [() => find(1, 'chain:pitch').remove(), 'Remove Transpose', 'Transpose', ''],
    [() => p.tune({ audioMixFieldPan: -20 }), 'Pan', '0', '-20'],
  ]
  for (const [edit, name] of expected) {
    edit()
    assert.ok(h.look(), name)
  }
  await settle()
  const view = await app('history')
  const rows = view.querySelector('step-sheet').rows.slice(1)
  assert.deepEqual(Array.from(rows, ({ name, before, after }) => [name, before, after]), expected.map(([, ...row]) => row))
})

test('a second device of a kind has the words of the first one in History', async t => {
  const { api, p, h, settle, app } = mounted(t)
  await settle()
  p.addMidiTrack()
  p.addAudioTrack()
  p.addReturn('C')
  h.look()
  const returnC = p.returnChannel('C')
  // Where it goes, the track and the title on the desk, then one dial with its label and two values.
  // The desk gives both devices the same title, so History does too.
  const kinds = [
    [1, 'chain:pitch', 'MIDI 1', 'Transpose', 'semitones', 'Pitch', 0, 3],
    [1, 'chain:glassfin', 'MIDI 1', 'Glassfin', 'strike', 'Strike', 71, 40],
    ['Falls', 'strip:EQ', 'Audio 1', 'Equalizer', 'audioEqMix', 'Mix', 100, 60],
    ['Falls', 'strip:Tape', 'Audio 1', 'TAPELORD', 'audioTapeMix', 'Mix', 100, 60],
    ['Falls', 'strip:EQ+:classic', 'Audio 1', 'EQ+', 'hp', 'Hp', 0, 1],
    ['Falls', 'strip:Avenue', 'Audio 1', 'Waterfall Avenue', 'quality', 'Quality', 0, 1],
    ['Falls', 'constellation:spillway', 'Audio 1', 'Spillway Drive-In', 'delayMode', 'Delay units', 0, 1],
    [returnC, 'strip:EQ', 'Return C', 'Equalizer', 'audioEqMix', 'Mix', 100, 60],
    [returnC, 'strip:Avenue', 'Return C', 'Waterfall Avenue', 'quality', 'Quality', 0, 1],
    // Return A has no order of its own yet. Its first effect also writes down the ones it starts with.
    ['TapeA', 'strip:Glue', 'Return A', 'Glue compressor', 'audioGlueLookahead', 'Glue lookahead', 0, 1],
    ['Master', 'strip:EQ', 'Main', 'Equalizer', 'audioEqMix', 'Mix', 100, 60],
    ['Master', 'constellation:spillway', 'Main', 'Spillway Drive-In', 'delayMode', 'Delay units', 0, 1],
  ]
  const expected = []
  for (const [place, key, track, title, dial, label, from, to] of kinds) {
    const midi = typeof place === 'number'
    const devices = () => (midi ? api.trackDevices(p, place) : api.stripDevices(p, place))
    const step = (edit, name, old = '', next = '') => {
      const result = edit()
      assert.ok(h.look(), track + ': ' + name)
      expected.push([name, track, old, next])
      return result
    }
    const uids = []
    const find = uid => devices().find(d => d.uid === uid)
    for (const which of ['first', 'second']) {
      const uid = step(() => (midi ? api.addDevice : api.addStripDevice)(p, place, key), 'Add ' + title, '', title)
      assert.ok(!uids.includes(uid), which)
      uids.push(uid)
      step(() => find(uid).settings.write({ [dial]: to }), title + ' · ' + label, String(from), String(to))
      step(() => find(uid).setBypassed(true), title + ' · Power', 'On', 'Off')
      step(() => find(uid).setBypassed(false), title + ' · Power', 'Off', 'On')
    }
    const [first, second] = uids
    // The first Avenue has a fixed place at the end of its strip.
    if (!key.endsWith(':Avenue')) step(() => find(second).moveTo(find(first).index), 'Move ' + title)
    step(() => find(second).remove(), 'Remove ' + title, title)
    step(() => find(first).remove(), 'Remove ' + title, title)
  }
  const view = await app('history')
  const rows = view.querySelector('step-sheet').rows.slice(-expected.length)
  assert.deepEqual(Array.from(rows, r => [r.name, r.place, r.before, r.after]), expected)
})

test('History names the effect that came, went or moved, not the copies it pushed along', async t => {
  const { api, p, h, settle } = mounted(t)
  await settle()
  p.addAudioTrack()
  h.look()
  const steps = []
  const step = edit => {
    edit()
    assert.ok(h.look())
    const { name, track } = h.step(h.line.at)
    steps.push(name + ' on ' + track)
  }
  const add = key => step(() => api.addStripDevice(p, 'Falls', key))
  const at = index => api.stripDevices(p, 'Falls')[index]
  for (const key of ['strip:Tape', 'strip:EQ', 'strip:EQ', 'strip:Avenue', 'strip:Avenue', 'constellation:spillway', 'constellation:spillway'])
    add(key)
  // From here on Tape is the only one of its kind. Every copy after it gets another index.
  step(() => at(0).moveTo(4))
  step(() => at(4).moveTo(0))
  step(() => at(3).moveTo(0))
  step(() => api.stripDevices(p, 'Falls').find(d => d.entry.key === 'strip:Tape').remove())
  step(() => p.removeAudioTrack('Falls'))
  assert.deepEqual(steps, [
    'Add TAPELORD on Audio 1',
    'Add Equalizer on Audio 1',
    'Add Equalizer on Audio 1',
    'Add Waterfall Avenue on Audio 1',
    'Add Waterfall Avenue on Audio 1',
    'Add Spillway Drive-In on Audio 1',
    'Add Spillway Drive-In on Audio 1',
    'Move TAPELORD on Audio 1',
    'Move TAPELORD on Audio 1',
    'Move Waterfall Avenue on Audio 1',
    'Remove TAPELORD on Audio 1',
    'Remove Audio 1 on Audio 1',
  ])
})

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
  api.addDevice(p, 1, 'px')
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
  assert.deepEqual(rows().slice(0, 7).map(r => r.dataset.id),
    ['~song', '~changed', '~favorites', '~tags', '~recent', '~mine', '~shared'])
  assert.deepEqual(rows().slice(7, 11).map(r => r.dataset.id), ['1', '1/1:px', '1/' + pitch, '1/1:wf33'])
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
  assert.ok(view.host.library.has('1#name', '~recent'))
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

test('Explorer browses track and modulation folders without edits and follows Undo on each dial', async t => {
  const { desk, p, h, app, search, settle, event, key, window } = mounted(t)
  window.Element.prototype.checkVisibility ??= function () { return this.isConnected }
  p.addMidiTrack()
  const view = await app('explorer')
  const tree = view.querySelector('tree-view')
  const row = id => tree.shadowRoot.querySelector(`[role=treeitem][data-id="${id}"]`)
  const expand = async id => {
    assert.ok(row(id), id)
    if (row(id).getAttribute('aria-expanded') === 'false') {
      key(row(id), 'ArrowRight')
      await settle()
    }
    assert.equal(row(id).getAttribute('aria-expanded'), 'true', id)
  }
  const before = desk.documents.save()
  const size = h.size
  await search(view, 'MIDI 1 pan')
  const controls = row(tree.selected).parentElement.closest('[role=treeitem]')
  assert.match(controls.querySelector('.row').textContent, /Controls/)
  assert.equal(view.querySelector('.controls input').valueAsNumber, 64)
  await search(view, '')
  await expand('modulation')
  assert.match(row('modulation/sensor').textContent, /Sens0R.*Sidechain/)
  assert.match(row('modulation/octopus').textContent, /Octopus/)
  await expand('modulation/lfo')
  for (const lane of 'ABCD') assert.ok(row('modulation/lfo/' + lane).textContent.includes('LFO ' + lane))
  await expand('modulation/lfo/A')
  row('modulation/lfo/A#depthA').querySelector('.row').click()
  await settle()
  assert.equal(h.size, size)
  assert.equal(desk.documents.save(), before)
  const slider = () => view.querySelector('setting-row').shadowRoot.querySelector('flow-slider')
  const edit = async (field, value) => {
    assert.equal(view.querySelectorAll('setting-row').length, 1)
    assert.equal(slider().param, field)
    const previous = p.settings[field]
    const input = slider().shadowRoot.querySelector('input[type=range]')
    input.valueAsNumber = value
    event('input', input)
    await settle()
    assert.equal(p.settings[field], value)
    assert.ok(h.undo())
    await settle()
    assert.equal(slider().param, field)
    assert.equal(slider().value, previous)
    assert.equal(desk.documents.save(), before)
  }
  await edit('depthA', 37)
  await search(view, 'sidechain chainDepth')
  assert.match(tree.selected, /^modulation\/sensor[/#]/)
  await edit('chainDepth', -29)
  for (const id of ['midi', 'sensor', 'lfo', 'octopus']) assert.ok(!desk.desktop.isOpen(id), id)
  key(row(tree.selected), 'Enter')
  await settle()
  assert.ok(desk.desktop.isOpen('sensor'))
  assert.equal(desk.documents.save(), before)
  assert.equal(desk.transport.playing, false)
})

test('Explorer connects LFO A and a sidechain to the same pan and saves their separate amounts', async t => {
  const { desk, p, app, search, settle, event, window } = mounted(t)
  window.Element.prototype.checkVisibility ??= function () { return this.isConnected }
  p.addAudioTrack()
  const view = await app('explorer')
  await search(view, 'Audio 1 pan')
  const slider = () => view.querySelector('.controls setting-row').shadowRoot.querySelector('flow-slider')
  const field = slider().param
  const socket = bit => slider().shadowRoot.querySelector(`[data-bit="${bit}"]`)
  const click = async button => {
    button.click()
    await settle()
  }
  const amount = async (root, percent) => {
    const input = root.querySelector('route-amount').shadowRoot.querySelector('input[type=range]')
    input.valueAsNumber = percent
    event('input', input)
    await settle()
  }
  if (!socket(1)) await click(slider().shadowRoot.querySelector('button.map'))
  await click(socket(1))
  assert.equal(p.settings.routes[field], 1)
  await click(socket(1))
  await amount(slider().shadowRoot, 35)
  await click(slider().shadowRoot.querySelector('[aria-label="Close amount"]'))
  await click(socket(16))
  const sidechain = () => slider().shadowRoot.querySelector('sidechain-fields').shadowRoot
  const source = sidechain().querySelector('route-sources').shadowRoot.querySelector('button[data-lane]')
  const lane = Number(source.dataset.lane)
  await click(source)
  await amount(sidechain(), -40)
  const mapping = () => [
    p.settings.routes[field], p.settings.chainLanes[field] ?? 0,
    p.settings.routeAmounts[field][1], p.settings.routeAmounts[field][16],
  ]
  assert.deepEqual(mapping(), [17, lane, .35, -.4])
  assert.ok(!desk.desktop.isOpen('sensor'))
  const saved = desk.documents.save()
  await search(view, 'modulation pan')
  const tree = view.querySelector('tree-view').shadowRoot
  const targets = id => tree.querySelector(`[data-id="modulation/${id}"]`)?.textContent ?? ''
  assert.match(targets('lfo/A'), /pan/i)
  assert.match(targets('sensor'), /pan/i)
  assert.equal(desk.documents.save(), saved)
  p.connect(field, 16, false)
  await settle()
  assert.equal(p.settings.routes[field], 1)
  assert.match(targets('lfo/A'), /pan/i)
  assert.doesNotMatch(targets('sensor'), /pan/i)
  desk.documents.load(saved)
  await settle()
  assert.deepEqual(mapping(), [17, lane, .35, -.4])
})

test('Explorer keeps the same search result when an earlier track gains a matching device', async t => {
  const { api, p, s, app, search, settle, event } = mounted(t)
  p.addMidiTrack()
  p.addMidiTrack()
  const uid = api.addDevice(p, 2, 'chain:pitch')
  const view = await app('explorer')
  await search(view, 'transpose pitch')
  const tree = view.querySelector('tree-view')
  const selected = '2/' + uid + '#semitones'
  assert.equal(tree.selected, selected)
  api.addDevice(p, 1, 'chain:pitch')
  await settle()
  assert.equal(tree.selected, selected)
  const input = view.querySelector('.controls input[type=range]')
  input.valueAsNumber = 7
  event('input', input)
  await settle()
  assert.deepEqual([s.chain(1).values.semitones, s.chain(2).values.semitones], [0, 7])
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
  // Adding another Bent Reed now makes an independent insert. Move this
  // slot explicitly to check that History and its edits follow it.
  const move = strip => p.setConstellation({
    ...p.constellation,
    bentreed: { ...p.constellation.bentreed, strip, index: 0 },
  })
  move('TapeA')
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
  move('Master')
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

test('Explorer lists each copy of an effect once on its own strip', async t => {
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
    .map(row => row.dataset.id).filter(id => /\/(constellation|copy):[^#]+$/.test(id))
  assert.deepEqual(places(), [strip + '/' + uid])
  assert.equal(h.step(h.line.at).name, 'Add Bent Reed Saloon')
  const second = api.addStripDevice(p, 'Master', uid)
  await settle()
  assert.notEqual(second, uid)
  assert.deepEqual(places(), [strip + '/' + uid, 'Master/' + second])
  assert.ok(!desk.desktop.isOpen('midi'))
})

test('Explorer toggles the current rack and drops input after a move', async t => {
  const { api, p, window, event, settle } = mounted(t)
  const first = p.addMidiTrack(), next = p.addMidiTrack()
  const key = 'constellation:cascade8'
  const uid = api.addTo(p, first, key)
  const device = api.devicesOn(p, first).find(row => row.uid === uid)
  const controls = api.deviceControls(p, device)
  const field = name => {
    const host = window.document.createElement('div')
    api.render(controls.find(c => c.key === name).view(), host)
    window.document.body.append(host)
    return host.querySelector('button, input')
  }
  const power = field('power'), amount = field('amount'), level = field('slot-level')
  const read = () => p.constellation.cascade8
  power.click()
  assert.equal(read().on, false)
  power.click()
  assert.equal(read().on, true)
  api.addTo(p, next, key)
  const moved = structuredClone(read())
  assert.equal(moved.channel, next)
  for (const el of [amount, level]) {
    el.value = el.min
    event('input', el)
  }
  power.click()
  await settle()
  assert.deepEqual(structuredClone(read()), moved)
})

test('Explorer restores a refused PX period or velocity to the last value accepted in this burst', async t => {
  const { p, s, app, settle, event } = mounted(t)
  p.addMidiTrack()
  s.setStep(1, 1, { velocity: 80, bar: 5 })
  s.setStep(1, 2, { velocity: 90 })
  const view = await app('explorer')
  const tree = view.querySelector('tree-view')
  tree.shadowRoot.querySelector('[data-id="1/1:px"] .row').click()
  await settle()
  const move = (label, value) => {
    const el = view.querySelector(`input[aria-label="Step 2 · ${label}"]`)
    el.value = String(value)
    event('input', el)
    return el.valueAsNumber
  }
  assert.equal(move('Bar', 3), 3)
  assert.equal(move('Bar', 7), 3)
  assert.equal(s.stepBars, 15)
  assert.equal(move('Velocity', 0), 0)
  assert.equal(move('Bar', 7), 7)
  assert.equal(move('Velocity', 127), 0)
  assert.equal(s.stepBars, 5)
  assert.equal(move('Bar', 2), 2)
  assert.equal(move('Velocity', 127), 127)
  assert.equal(s.stepBars, 10)
  await settle()
})

test('Explorer rejects crossing note ranges even when both thumbs still have their old bounds', async t => {
  const { api, p, s, app, settle, event } = mounted(t)
  const n = p.addMidiTrack()
  const uid = api.addDevice(p, n, 'chain:range')
  const view = await app('explorer')
  const tree = view.querySelector('tree-view')
  tree.shadowRoot.querySelector(`[data-id="${n}/${uid}"] .row`).click()
  await settle()
  const low = view.querySelector('input[aria-label="Low note"]')
  const high = view.querySelector('input[aria-label="High note"]')
  const move = (input, value) => {
    input.valueAsNumber = value
    event('input', input)
    return input.valueAsNumber
  }
  assert.equal(move(low, 35), 35)
  assert.equal(move(high, 63), 63)
  assert.equal(move(low, 64), 35)
  assert.equal(move(high, 34), 63)
  assert.equal(move(high, 35), 35)
  await settle()
  const { lowNote, highNote } = s.chain(n).values
  assert.deepEqual([lowNote, highNote, +low.max, +high.min], [35, 35, 35, 35])
})

test('Explorer keeps both sample edges across a burst and accepts returning to the displayed value', async t => {
  const { api, p, window, event, settle } = mounted(t)
  for (const id of ['onewave', 'legowelt']) {
    const track = p.addMidiTrack()
    const uid = api.addDevice(p, track, `chain:${id}`)
    const device = api.trackDevices(p, track).find(row => row.uid === uid)
    const prefix = id === 'onewave' ? '' : 'p1.'
    const fields = ['start', 'end', 'loopStart', 'loopEnd']
    const controls = api.deviceControls(p, device)
    const sliders = fields.map(field => {
      const host = window.document.createElement('div')
      api.render(controls.find(c => c.key === prefix + field).view(), host)
      return host.querySelector('input[type=range]')
    })
    const move = (i, value) => {
      sliders[i].valueAsNumber = value
      event('input', sliders[i])
    }
    const edges = () => {
      const patch = device.settings.read()
      return fields.map(field => patch[prefix + field])
    }
    const initial = edges()
    move(0, 20)
    move(1, 70)
    move(3, 45)
    move(2, 15)
    assert.deepEqual(edges(), [20, 70, 15, 45], id)
    // Old thumb bounds would allow both moves to cross the other end.
    move(0, 98)
    move(3, 40)
    move(2, 60)
    assert.deepEqual(edges(), [69, 70, 38, 40], id)
    for (const i of [1, 0, 3, 2]) move(i, initial[i])
    assert.deepEqual(edges(), initial, id)
  }
  await settle()
})

test('Explorer bounds each slice edit against live markers and preserves the cuts heard in old songs', async t => {
  const { api, p, desk, window, device, event, read, settle } = await sampler(t, 'legowelt')
  const write = patch => device().settings.write(patch)
  const markers = () => [read()['p0.cut1'], read()['p0.cut2']]
  const drawMarkers = () => {
    const controls = api.deviceControls(p, device())
    const sliders = [1, 2].map(i => {
      const host = window.document.createElement('div')
      api.render(controls.find(c => c.key === `p0.cut${i}`).view(), host)
      return host.querySelector('input[type=range]')
    })
    return (i, value) => {
      const slider = sliders[i - 1]
      slider.valueAsNumber = value
      event('input', slider)
    }
  }
  write({ 'p0.chop': 4, 'p0.cut1': 25 })
  const drag = drawMarkers()
  drag(2, 26)
  drag(1, 49)
  assert.deepEqual(markers(), [25, 26])
  drag(2, 36.25)
  drag(1, 49)
  assert.deepEqual(markers(), [35.25, 36.25])
  write({ 'p0.chop': 2, 'p0.cut2': 0 })
  drag(2, 70)
  assert.deepEqual(markers(), [35.25, 0])

  write({ 'p0.chop': 4, 'p0.cut1': 49, 'p0.cut2': 26 })
  desk.documents.load(desk.documents.save())
  await settle()
  const edit = drawMarkers()
  assert.deepEqual(markers(), [49, 26])
  edit(1, 10)
  assert.deepEqual(markers(), [10, 50])
  desk.documents.load(desk.documents.save())
  await settle()
  assert.deepEqual(markers(), [10, 50])
})

test('playback updates live mixer controls without rebuilding the desk or its routes', async t => {
  const { window, desk, p, shell, settle } = mounted(t)
  const { desktop, transport } = desk
  const bus = p.addAudioTrack()
  await desktop.open('history')
  await desktop.open('interface')
  await settle()
  assert.equal(desktop.isOpen('midi'), false)
  let renders = 0
  const render = shell.render.bind(shell)
  shell.render = () => { renders++; return render() }

  // Deliver one live frame per display interval, without opening a sound device.
  let now = window.performance.now()
  window.performance.now = () => now
  let frame
  Object.defineProperty(p, 'live', { get: () => frame ?? p.settings })
  const tick = async level => {
    frame = { ...p.settings, audioLevel: level }
    now += 110
    transport.dispatchEvent(new window.Event('tick'))
    await settle()
  }
  await tick(42)
  assert.equal(renders, 0, 'static windows do not need transport frames')

  await desktop.open('mixer')
  await settle()
  const mixer = shell.shadowRoot.querySelector('sound-mixer')
  const panel = mixer.parentElement
  const master = () => mixer.shadowRoot.querySelector('.console mix-strip[track=Master]')
    .shadowRoot.querySelector('audio-fader')
  const strips = mixer.audioStrips
  assert.equal(master().value, 42)
  renders = 0
  await tick(35)
  assert.equal(master().value, 35)
  assert.equal(mixer.audioStrips, strips)
  assert.equal(renders, 0)

  panel.folded = true
  await panel.updateComplete
  await tick(19)
  assert.equal(master().value, 35, 'a folded window does not paint')
  panel.folded = false
  await settle()
  assert.equal(master().value, 19, 'unfolding catches up without another tick')
  Object.defineProperty(window.document, 'hidden', { configurable: true, value: true })
  await tick(28)
  assert.equal(master().value, 19)
  delete window.document.hidden
  window.document.dispatchEvent(new window.Event('visibilitychange'))
  await settle()
  assert.equal(master().value, 28)
  assert.equal(renders, 0)

  p.renameAudio(1, 'Echoes')
  await settle()
  assert.equal(mixer.audioStrips.get(bus).title, 'Echoes')
  frame = undefined
  transport.dispatchEvent(new window.Event('change'))
  await settle()
  assert.equal(master().value, p.settings.audioLevel, 'transport changes bypass the display gate')
})

test('Explorer favorites, tags and folders keep addresses and Changed follows edits and Undo', async t => {
  const { desk, p, h, app, search, settle, event } = mounted(t)
  p.addMidiTrack()
  const view = await app('explorer')
  const tree = view.querySelector('tree-view')
  const group = id => tree.nodes.find(row => row.id === '~' + id)
  const song = desk.documents.save()
  const size = h.size
  await search(view, 'LFO C depth')
  assert.equal(tree.selected, 'modulation/lfo/C#depthC')
  const click = async selector => {
    view.querySelector(selector).click()
    await settle()
  }
  await click('[aria-label^="Pin "]')
  await click('[aria-label^="Tags for "]')
  const editor = view.querySelector('tag-editor').shadowRoot
  editor.querySelector('input').value = 'Movement'
  event('input', editor.querySelector('input'))
  event('submit', editor.querySelector('form'))
  await settle()
  await click('[aria-label="Add to folder"]')
  view.querySelector('.folders input').value = 'Take #1 / Live'
  event('submit', view.querySelector('.folders form'))
  await settle()
  await search(view, '')
  assert.equal(h.size, size)
  assert.equal(desk.documents.save(), song)
  assert.equal(group('changed').count, 0)
  assert.equal(group('favorites').count, 1)
  assert.equal(group('recent').count, 0)
  assert.equal(group('tags').children[0].label, 'Movement')
  assert.equal(group('mine').children[0].label, 'Take #1 / Live')
  const saved = group('mine').children[0].children[0].id
  await search(view, 'Movement')
  assert.equal(tree.selected, '~tags/Movement')
  await search(view, '')
  await click('[aria-label="Expand all"]')
  await tree.showNode(saved)
  tree.shadowRoot.querySelector('[data-id="' + saved + '"] .row').click()
  await settle()
  const dial = view.querySelector('setting-row').shadowRoot.querySelector('flow-slider')
  assert.equal(dial.param, 'depthC')
  const input = dial.shadowRoot.querySelector('input[type=range]')
  input.valueAsNumber = 49
  event('input', input)
  await settle()
  assert.equal(p.settings.depthC, 49)
  assert.equal(group('changed').count, 1)
  assert.equal(group('recent').count, 1)
  assert.ok(h.undo())
  await settle()
  assert.equal(group('changed').count, 0)
  assert.equal(group('recent').count, 1)
  await click('[aria-label="Collapse all"]')
  assert.equal(tree.expanded.size, 0)
  await search(view, 'LFO C depth')
  await click('[aria-label^="Unpin "]')
  await search(view, '')
  assert.equal(group('favorites').count, 0)
  assert.equal(group('mine').count, 1)
  assert.equal(desk.documents.save(), song)
})

test('Explorer keeps edits on their LFO bank and can follow a sidechain destination with the mixer closed', async t => {
  const { desk, p, app, search, settle, event, key } = mounted(t)
  p.addAudioTrack()
  const pan = 'audioMixFallsPan'
  p.route({ key: pan, bit: 16, lane: 0, amount: .4 })
  const view = await app('explorer')
  const tree = view.querySelector('tree-view')
  const original = desk.documents.save()
  for (const lane of 'ABCD') {
    await search(view, 'LFO ' + lane + ' rate')
    assert.equal(tree.selected, 'modulation/lfo/' + lane + '#rate' + lane)
    assert.equal(view.querySelector('setting-row').field, 'rate' + lane)
    assert.match(view.querySelector('.song-details').textContent, /Song value.*Live.*Studio default/s)
  }
  await search(view, 'SC pan')
  const match = 'modulation/sensor/destinations#' + pan
  assert.equal(tree.selected, match)
  assert.match(view.querySelector('.song-details').textContent, /Mapped sources/)
  const item = await tree.showNode(match)
  assert.ok(item)
  key(item, 'Enter')
  event('keyup', item, { key: 'Enter' })
  await settle()
  assert.ok(desk.desktop.isOpen('sensor'))
  assert.ok(!desk.desktop.isOpen('midi'))
  assert.equal(desk.documents.save(), original)
})

test('The selected setting has one owner link, and the modulation apps work without tracks', async t => {
  const { desk, p, app, search, settle } = mounted(t)
  const view = await app('explorer')
  const tree = view.querySelector('tree-view')
  const saved = desk.documents.save()
  assert.equal(p.tracks.midi.length + p.tracks.audio.length, 0)
  await search(view, 'LFO Studio')
  assert.equal(tree.selected, 'modulation/lfo')
  await search(view, 'LFO D depth')
  const selected = await tree.showNode('modulation/lfo/D#depthD')
  const jump = selected.querySelectorAll('.action button')
  assert.equal(jump.length, 1)
  assert.match(jump[0].getAttribute('aria-label'), /LFO Studio/)
  assert.ok(!view.querySelector('article [aria-label^="Open "]'))
  jump[0].click()
  await settle()
  assert.ok(desk.desktop.isOpen('lfo'))
  assert.ok(!desk.desktop.isOpen('midi'))
  assert.equal(desk.documents.save(), saved)
})

test('a second Explorer merges recent edits and pins with the first desk', async t => {
  const { app, window, settle } = mounted(t)
  const a = (await app('explorer')).host.library
  const Library = a.constructor
  const b = new Library()
  const pin = 'modulation/lfo/C#depthC'
  const other = 'modulation/lfo/D#depthD'
  a.toggle(pin)
  a.toggle(pin, 'folder/My set')
  b.edited(other, { value: 0 }, {}, {}, { value: 34 })
  b.toggle(other)
  const saved = new Library()
  assert.ok(saved.has(pin) && saved.has(other))
  assert.ok(saved.has(pin, 'folder/My set'))
  assert.ok(saved.has(other, '~recent'))
  window.dispatchEvent(new window.StorageEvent('storage', { key: 'waterfallmusic.explorer.v1' }))
  await settle()
  assert.ok(a.has(other))
})

test('the destination arrow on LFO A opens A even for a send to B', async t => {
  const { p, app, search, settle, shell } = mounted(t)
  p.addAudioTrack()
  const send = 'audioMixFallsTapeB'
  p.route({ key: send, bit: 1, lane: 0, amount: 0.4 })
  const view = await app('explorer')
  await search(view, 'LFO A ' + send)
  const row = await view.querySelector('tree-view').showNode('modulation/lfo/A/destinations#' + send)
  row.querySelector('.action button').click()
  await settle()
  const find = el => {
    if (el.matches('lfo-rack')) return el
    for (const child of [...el.children, ...(el.shadowRoot?.children ?? [])]) {
      const found = find(child)
      if (found) return found
    }
  }
  assert.equal(find(shell).channel, 'A')
})
