// Exercise the complete desktop. Layout, navigation and bookmarks must never
// become project edits. A watcher can change a value while Explorer is closed.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'

async function page(t) {
  const { api, desk, errors, window } = musicDesk(t)
  const { project, desktop, documents, shell, history } = desk
  window.Element.prototype.checkVisibility ??= function () { return this.isConnected }
  project.addMidiTrack()
  project.sequence.setChannel(1, { pan: 37 })
  const original = documents.save()
  project.sequence.setChannel(1, { pan: 27 })
  documents.load(original)
  const settle = async () => {
    await shell.updateComplete
    await new Promise(resolve => setTimeout(resolve))
    await shell.updateComplete
    assert.deepEqual(errors.map(error => error.message), [])
  }
  const open = async () => {
    await desktop.open('explorer')
    await settle()
    return shell.shadowRoot.querySelector('music-explorer')
  }
  const view = await open()
  const root = view.shadowRoot
  const tree = root.querySelector('tree-view')
  const press = async button => {
    assert.ok(button)
    button.click()
    await settle()
  }
  const go = async id => {
    await press(root.querySelector('button[aria-label="Go to"]'))
    const form = root.querySelector('.lookup')
    form.querySelector('input').value = id
    form.dispatchEvent(new window.Event('submit', { cancelable: true }))
    await settle()
  }
  const select = async id => {
    const row = await tree.showNode(id)
    assert.ok(row, id)
    await press(row.querySelector('.row'))
  }
  const key = (el, key, options = {}) => el.dispatchEvent(new window.KeyboardEvent('keydown',
    { key, bubbles: true, composed: true, cancelable: true, ...options }))
  return { api, view, controls: desk.controls, root, window, tree, project, history, shell, original, documents, desktop, open, press, go, select, key, settle }
}

test('Three Explorer panes track the active editor and remember both dividers, folds and Go to', async t => {
  const { view, root, tree, open, go, press, key, desktop, original, documents, settle } = await page(t)
  view.width = 1100
  await settle()
  const shape = () => root.querySelector('.workspace').dataset.shape
  assert.equal(shape(), 'three')
  const [left, right] = root.querySelectorAll('column-splitter')
  const before = [left.value, right.value]
  key(left, 'ArrowRight')
  await settle()
  key(right, 'ArrowLeft')
  await settle()
  assert.deepEqual([left.value, right.value], before.map(size => size + 16))
  await go('MIDI 1 / Controls / Pan')
  assert.equal(tree.selected, '1#pan')
  assert.ok(tree.expanded.has('1/controls'))
  assert.equal(root.querySelector('article .control[data-current]').dataset.id, '1#pan')
  assert.ok(root.querySelector('article .control[data-id="1#volume"]'), 'Go to preserves the sibling controls')
  assert.equal(root.querySelector('.about .song-details').dataset.control, '1#pan')
  assert.ok(!root.querySelector('article .song-details'))
  await go('modulation/lfo/D#rateD')
  assert.equal(tree.selected, 'modulation/lfo/D#rateD')
  assert.equal(root.querySelector('.about .song-details').dataset.control, tree.selected)
  await go('Not a valid path')
  assert.equal(tree.selected, 'modulation/lfo/D#rateD')
  assert.match(root.textContent, /No unique setting/)
  await press(root.querySelector('.lookup button[type=button]'))
  desktop.close('explorer')
  await settle()
  const reopened = await open()
  reopened.width = 1100
  await settle()
  const next = reopened.shadowRoot
  assert.equal(next.querySelector('tree-view').selected, 'modulation/lfo/D#rateD')
  assert.deepEqual([...next.querySelectorAll('column-splitter')].map(node => node.value), before.map(size => size+16))
  for (const [width, columns] of [[760,3],[759,2],[480,2],[479,1],[330, 1]]) {
    reopened.width = width
    await settle()
    assert.equal(next.querySelectorAll('column-splitter').length, columns-1)
    assert.equal(next.querySelector('.song-details').dataset.control, 'modulation/lfo/D#rateD')
    assert.equal(!!next.querySelector('tree-view .inline-editor article'), columns===1)
    if (columns < 3) {
      const opener = next.querySelector('button[aria-controls="setting-details"]')
      const panel = next.querySelector('aside.about')
      assert.ok(panel.hidden)
      await press(opener)
      assert.equal(panel.hidden,false)
      assert.equal(next.activeElement,panel)
      await press(panel.querySelector('button[aria-label="Close details"]'))
      assert.ok(panel.hidden)
      assert.equal(next.activeElement,opener)
    }
  }
  assert.equal(documents.save(), original)
  assert.equal(desktop.isOpen('midi'), false)
})

test('Changed compares external edits and wiring to the opened song, and a full restore is undoable', async t => {
  const { project, documents, original, desktop, open, history, press, settle } = await page(t)
  desktop.close('explorer')
  await settle()
  project.sequence.setChannel(1, { pan: 17 })
  project.tune({ depthD: 72 })
  project.route({ key: 'depthD', bit: 1, amount: .53 })
  project.addMidiTrack()
  await settle()
  const root = (await open()).shadowRoot
  const tree = root.querySelector('tree-view')
  const edits = () => tree.nodes.find(row => row.id === '~changed').children
  assert.ok(edits().some(row => row.id.endsWith('1%23pan')))
  assert.ok(edits().some(row => row.id.endsWith('%23depthD')))
  await press((await tree.showNode('~changed')).querySelector('.row'))
  const changed = documents.save()
  const button = label => [...root.querySelectorAll('button')].find(node => node.textContent.trim() === label)
  await press(button('Reset all'))
  assert.equal(documents.save(), changed, 'confirmation still pending')
  await press(button('Restore song'))
  assert.equal(documents.save(), original)
  assert.equal(edits().length, 0)
  assert.ok(history.undo())
  await settle()
  assert.equal(documents.save(), changed)
  assert.ok(history.redo())
  await settle()
  assert.equal(documents.save(), original)
})

test('Recent has a stable depth, a clear action and a detachable live control panel', async t => {
  const { project, root, tree, window, desktop, shell, select, go, press, settle } = await page(t)
  await go('1#pan')
  const edit = async (scope, value) => {
    const input = scope.querySelector('input[type=range]')
    assert.ok(input)
    input.valueAsNumber = value
    input.dispatchEvent(new window.Event('input', { bubbles:true, composed:true }))
    await settle()
    assert.equal(project.sequence.channel(1,false).pan, value)
  }
  await edit(root, 42)
  await select('~recent')
  const depth = root.querySelector('.bar music-dropdown')
  assert.equal(depth.label, 'Recent edits limit')
  for (const detail of ['10', '20', '100', '50']) {
    root.querySelector('.bar music-dropdown').dispatchEvent(new window.CustomEvent('drop-choose', { detail }))
    await settle()
    assert.equal(root.querySelector('.bar music-dropdown').value, detail)
  }
  assert.equal(tree.nodes.find(n => n.id === '~recent').count, 1)
  await press(root.querySelector('[aria-label="Open as compact panel"]'))
  assert.ok(!desktop.isOpen('explorer'))
  const panel = shell.shadowRoot.querySelector('music-folder-panel').shadowRoot
  await edit(panel, 53)
  await press(panel.querySelector('nav button:last-child'))
  assert.ok(panel.querySelector('.across'))
  await press(panel.querySelector('nav button'))
  const reopened = shell.shadowRoot.querySelector('music-explorer').shadowRoot
  assert.equal(reopened.querySelector('tree-view').selected, '~recent')
  assert.equal(reopened.querySelector('.bar music-dropdown').value, '50')
  await press([...reopened.querySelectorAll('button')].find(n => n.textContent === 'Clear'))
  assert.equal(reopened.querySelector('tree-view').nodes.find(n => n.id === '~recent').count, 0)
  assert.equal(desktop.isOpen('midi'), false)
})

test('Music opens Explorer from N and keeps Ctrl+G, rebinding and exact entry inside the desk', async t => {
  const { controls, desktop, root, view, key, project, settle, window } = await page(t)
  assert.equal(controls.devices.routes['key:n']?.[0].target, '@open.explorer')
  assert.ok(controls.freeKeys().includes('key:y') || controls.devices.routes['key:y']?.[0].target.startsWith('note:'))
  assert.equal(key(view, 'g', {ctrlKey:true}), false)
  await settle()
  const form = root.querySelector('.lookup')
  const path = form.querySelector('input')
  assert.equal(root.activeElement, path)
  path.value = '1#pan'
  form.dispatchEvent(new window.Event('submit', { cancelable:true }))
  await settle()
  const pan = () => project.sequence.channel(1).pan
  assert.equal(root.activeElement,root.querySelector('input[type=range]'))
  assert.equal(controls.devices.explorer.assign('accept','F7'), '')
  assert.equal(controls.devices.explorer.assign('cancel','F8'), '')
  const edit = async (value, chord) => {
    root.querySelector('output').click()
    const input = root.querySelector('input[type=number]')
    input.value = String(value)
    key(input, chord)
    await settle()
  }
  await edit(63, 'F8')
  assert.equal(pan(),37)
  await edit(33, 'F7')
  assert.equal(pan(),33)
  controls.invoke('@open.explorer')
  await settle()
  assert.equal(desktop.isOpen('explorer'), false)
  controls.invoke('@open.explorer')
  await settle()
  assert.equal(desktop.active,'explorer')
  assert.equal(pan(),33)
})

test('Instrument pins and manual edits reach the Music library without recording undo or preset loads', async t => {
  const { window, desktop, shell, project, tree, original, documents, history, settle } = await page(t)
  await desktop.open('lfo')
  await settle()
  const face = shell.shadowRoot.querySelector('#desktop-lfo instrument-view')
  assert.ok(face?.hasAttribute('external-pins'))
  const send = async (name,detail) => {
    face.dispatchEvent(new window.CustomEvent(name,{detail, bubbles:true, composed:true}))
    await settle()
  }
  const ids = name => Array.from(tree.nodes.find(row => row.id === '~'+name).children, row => decodeURIComponent(row.id.split('/').at(-1)))
  await send('pin-setting','depthC')
  assert.deepEqual(ids('favorites'),['modulation/lfo/C#depthC'])
  assert.ok(face.pins.includes('depthC'))
  assert.equal(documents.save(),original)
  await send('tune',{depthB:37})
  assert.equal(project.settings.depthB,37)
  assert.deepEqual(ids('recent'),['modulation/lfo/B#depthB'])
  await send('tune',{depthA:41, depthD:62})
  assert.ok(history.undo())
  await settle()
  assert.deepEqual(ids('recent'),['modulation/lfo/B#depthB'])
  await send('pin-setting','depthC')
  assert.deepEqual(ids('favorites'),[])
})

test('Go to accepts a unique key or short strip path and rejects ambiguous labels without moving', async t => {
  const { tree, root, project, settle, go, press, documents } = await page(t)
  project.addMidiTrack()
  await settle()
  const saved = documents.save()
  await go('depthD')
  assert.equal(tree.selected,'modulation/lfo/D#depthD')
  await go('MIDI 2 / Pan')
  assert.equal(tree.selected,'2#pan')
  await go('Pan')
  assert.match(root.textContent,/No unique setting/)
  assert.equal(tree.selected,'2#pan')
  await press(root.querySelector('.lookup button[type=button]'))
  await go('Modulation / LFO Studio')
  assert.equal(tree.selected,'modulation/lfo')
  assert.ok(root.querySelector('.group'))
  const setting = root.querySelector('.control[data-id^="modulation/lfo/A#"]')
  assert.ok(setting)
  assert.equal(documents.save(),saved)
})

test('A finished song stays quick to browse, and only an edit compares it', async t => {
  const { api, view, root, window, shell, project, tree, go, open, desktop, settle } = await page(t)
  view.width = 1100
  for (let n = 1; n <= 4; n++) {
    if (n > 1) project.addMidiTrack()
    const uid = api.addTo(project, n, 'chain:legowelt')
    const device = api.devicesOn(project, n).find(row => row.uid === uid)
    const patch = {}
    for (const dial of api.deviceBank.get('legowelt').dials)
      if (/^p\d+\.(level|pan|tune|attack|release|cutoff|drive)$/.test(dial.key)) patch[dial.key] = Math.min(dial.max, dial.value + dial.step)
    device.settings.write(patch)
  }
  await settle()
  await go('1#pan')
  const song = tree.nodes.find(row => row.id === '~song')
  assert.ok(song.count > 300, song.count + ' settings differ from their defaults')
  // A held wheel reports a change and edits nothing. Nothing is listed again.
  const rows = view.rows
  for (const value of [20, 50, 90]) {
    project.sequence.hold([{ channel: 1, field: 'volume', value }])
    await settle()
  }
  project.sequence.hold([])
  await settle()
  assert.equal(view.rows, rows)
  // The dials follow a drag. The marks wait for its end.
  const { comparison } = view
  const compare = comparison.compare
  let compared = 0
  comparison.compare = function (rows) {
    compared++
    return compare.call(this, rows)
  }
  const pointer = (target, type) => target.dispatchEvent(Object.assign(
    new window.MouseEvent(type, { bubbles: true, composed: true }), { pointerId: 1, isPrimary: true }))
  pointer(shell, 'pointerdown')
  for (const pan of [40, 50, 60]) {
    project.sequence.setChannel(1, { pan })
    await settle()
    assert.equal(root.querySelector('.control[data-current] output').textContent, String(pan))
  }
  assert.equal(compared, 0)
  assert.ok(!comparison.changed.has('1#pan'))
  pointer(window, 'pointerup')
  await settle()
  await settle()
  assert.equal(compared, 1)
  assert.ok(comparison.changed.has('1#pan'))
  // The press that opens the window is still down when it draws for the first time.
  desktop.close('explorer')
  await settle()
  comparison.recipe.length = 0
  pointer(shell, 'pointerdown')
  const next = await open()
  pointer(window, 'pointerup')
  await settle()
  assert.notEqual(next, view)
  assert.ok(next.shadowRoot.querySelector('tree-view').nodes.find(row => row.id === '~song').count > 300)
})

test('Go to follows the path that Details shows, also through names with a slash', async t => {
  const { api, tree, project, settle, go, root, documents } = await page(t)
  project.addMidiTrack()
  project.sequence.renameChannel(2, 'Kick/Snare')
  const uid = api.addTo(project, 2, api.catalog().find(entry => entry.title === 'Slipgate').key)
  await settle()
  const saved = documents.save()
  await go('MIDI 2 · Kick/Snare › Pan')
  assert.equal(tree.selected, '2#pan')
  await go('midi 2/volume')
  assert.equal(tree.selected, '2#volume')
  const row = tree.nodes.flatMap(row => row.children ?? []).find(row => row.device?.uid === uid)
  const field = row.children.find(row => row.label.includes(' / '))
  assert.ok(field, 'a dial with a slash in its name')
  await go(field.id)
  const shown = root.querySelector('.song-details small[dir]').textContent
  assert.ok(shown.endsWith(field.label))
  await go('1#pan')
  await go(shown)
  assert.equal(tree.selected, field.id)
  assert.equal(documents.save(), saved)
})

test('Instrument pins and edits reach a device that was added after the first pin', async t => {
  const { api, window, desktop, shell, project, tree, history, settle } = await page(t)
  await desktop.open('lfo')
  await settle()
  const face = shell.shadowRoot.querySelector('#desktop-lfo instrument-view')
  const send = async (name, detail) => {
    face.dispatchEvent(new window.CustomEvent(name, { detail, bubbles: true, composed: true }))
    await settle()
  }
  const ids = name => Array.from(tree.nodes.find(row => row.id === '~' + name).children, row => decodeURIComponent(row.id.split('/').at(-1)))
  await send('pin-setting', 'depthC')
  const uid = api.addTo(project, 'Master', 'strip:EQ')
  await settle()
  const device = () => api.devicesOn(project, 'Master').find(row => row.uid === uid)
  const field = api.deviceControls(project, device()).find(row => row.studioKey && /gain/i.test(row.label))
  const address = 'Master/' + uid + '#' + field.key
  await send('pin-setting', field.studioKey)
  assert.deepEqual(ids('favorites'), ['modulation/lfo/C#depthC', address])
  assert.ok(face.pins.includes(field.studioKey), 'the face shows the new pin')
  await send('tune', { [field.studioKey]: 3 })
  assert.equal(project.settings[field.studioKey], 3)
  assert.deepEqual(ids('recent'), [address])
  // The same face must not offer a pin for a device that Undo took away.
  while (device()) assert.ok(history.undo())
  await settle()
  assert.ok(!face.pins.includes(field.studioKey))
})

test('A lone space in the search field keeps the selected setting', async t => {
  const { root, tree, window, go, settle } = await page(t)
  await go('1#pan')
  const input = root.querySelector('search-field').shadowRoot.querySelector('input')
  for (const text of [' ', '  ', '']) {
    input.value = text
    input.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
    await settle()
    assert.equal(tree.selected, '1#pan', JSON.stringify(text))
  }
})

test('A reopened Explorer is scrolled to where it was closed', async t => {
  const { tree, window, desktop, open, go, settle } = await page(t)
  await go('1#pan')
  // A browser reports 0 for an element that has left the page.
  let top = 0
  Object.defineProperty(tree, 'scrollTop', { get: () => (tree.isConnected ? top : 0), set: n => { top = n } })
  tree.scrollTop = 240
  tree.dispatchEvent(new window.Event('scroll'))
  desktop.close('explorer')
  await settle()
  const again = (await open()).shadowRoot.querySelector('tree-view')
  await settle()
  assert.notEqual(again, tree)
  assert.equal(again.scrollTop, 240)
})

test('A Favorites window says which track each of its dials belongs to', async t => {
  const { root, shell, project, go, select, press, settle } = await page(t)
  project.addMidiTrack()
  await settle()
  for (const id of ['1#pan', '2#pan']) {
    await go(id)
    await press(root.querySelector('[aria-label^="Pin "]'))
  }
  await select('~favorites')
  await press(root.querySelector('[aria-label="Open as compact panel"]'))
  const panel = shell.shadowRoot.querySelector('music-folder-panel').shadowRoot
  const names = Array.from(panel.querySelectorAll('.field small'), el => el.textContent)
  assert.equal(names.length, 2)
  assert.match(names[0], /^MIDI 1\b.* · Pan$/)
  assert.match(names[1], /^MIDI 2\b.* · Pan$/)
})

test('closing Explorer before its first render cannot reattach the project listeners', async t => {
  const { view, window, project } = await page(t)
  const child = Object.assign(window.document.createElement('music-explorer'), {
    project, comparison: view.comparison, devices: view.devices, visit: view.visit,
  })
  window.document.body.append(child)
  child.remove()
  await child.updateComplete
  assert.ok(!child.listening || child.listening.signal.aborted)
})

test('closing Explorer clears the pending Go to highlight', async t => {
  const { view, root, desktop, settle } = await page(t)
  await view.go('1#pan')
  const control = root.querySelector('.control[data-ring]')
  assert.ok(control)
  desktop.close('explorer')
  await settle()
  assert.ok(!control.hasAttribute('data-ring'))
})
