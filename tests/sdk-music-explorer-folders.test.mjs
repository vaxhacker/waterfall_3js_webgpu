// Exercise the actual desktop tree, including nested shadow-root gestures.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'

const storage = 'waterfallmusic.explorer.folders.v1'
const flat = 'waterfallmusic.explorer.v1'
const controls = { ctrlKey: true }
const create = { ctrlKey: true, shiftKey: true }

async function page(t, init = () => {}) {
  const { desk, window, errors } = musicDesk(t)
  const settle = async () => {
    await desk.shell.updateComplete
    await new Promise(done => setTimeout(done))
    assert.deepEqual(errors.map(e => e.message), [])
  }
  desk.project.addMidiTrack()
  init(window)
  await desk.launcher.open('explorer')
  await settle()
  const view = desk.shell.shadowRoot.querySelector('music-explorer').shadowRoot
  const tree = view.querySelector('tree-view')
  const group = (name = 'mine') => tree.nodes.find(node => node.id === '~' + name)
  const item = async id => {
    const row = await tree.showNode(id)
    assert.ok(row, 'Expected visible tree item ' + id)
    return row
  }
  const choose = async id => {
    const row = await item(id)
    row.querySelector('.row').click()
    await settle()
    assert.equal(tree.selected, id)
  }
  const key = async (target, name, options) => {
    const element = typeof target === 'string' ? await item(target) : target
    const event = new window.KeyboardEvent('keydown', { key: name, bubbles: true, composed: true, cancelable: true, ...options })
    element.dispatchEvent(event)
    window.dispatchEvent(new window.KeyboardEvent('keyup', { key: name, ...options }))
    assert.ok(event.defaultPrevented, name)
    await settle()
  }
  const act = async label => {
    const menu = view.querySelector('action-menu.folder-menu')
    assert.ok(menu, 'Expected a folder menu')
    await menu.updateComplete
    const button = menu.shadowRoot.querySelector('[aria-label="' + label + '"]')
    assert.ok(button, 'Expected menu item ' + label)
    button.click()
    await settle()
  }
  const edit = async value => {
    const field = tree.shadowRoot.querySelector('[data-folder-edit]')
    assert.ok(field, 'Expected a folder name, description or alias')
    assert.equal(tree.shadowRoot.activeElement, field)
    field.value = value
    field.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
    await key(field, 'Enter')
  }
  const expand = async id => {
    for (const path of id.split('/').map((_, i, all) => all.slice(0, i + 1).join('/'))) {
      if (tree.expanded.has(path)) continue
      const row = await item(path)
      row.querySelector('.twist').click()
      await settle()
    }
  }
  return { desk, view, window, tree, item, group, key, choose, act, edit, expand, settle }
}

test('Explorer upgrades flat folders, preserves unavailable links and edits nested names without touching the song', async t => {
  const { desk, tree, window, group, key, edit, choose, expand, view, act, settle } = await page(t, win => {
    win.localStorage.setItem(flat, JSON.stringify([['folder/Live / #1', ['1#pan', '1#pan', '2#pan']]]))
  })
  const before = desk.documents.save()
  const history = desk.history.size
  const parent = group().children[0]
  assert.equal(parent.label, 'Live / #1')
  assert.equal(parent.count, 1)
  await expand(parent.id)
  await choose(parent.id)
  await key(parent.id, 'n', create)
  await edit('On stage')
  const child = group().children[0].children[0]
  assert.equal(child.label, 'On stage')
  assert.equal(tree.selected, child.id)
  await key(child.id, 'F2')
  const input = tree.shadowRoot.querySelector('[data-folder-edit]')
  await key(input, 'Escape')
  assert.equal(group().children[0].children[0].label, 'On stage')
  await key(child.id, 'F2')
  await edit('Verse')
  assert.equal(group().children[0].children[0].label, 'Verse')
  assert.equal(group().children[0].children[0].id, child.id)
  view.querySelector('[aria-label="Folder actions"]').click()
  await settle()
  await act('Edit description')
  await edit('First take')
  assert.equal(view.querySelector('.folder-note').textContent.trim(), 'First take')
  await key(parent.id, 'x', controls)
  await key(child.id, 'v', controls)
  assert.match(view.querySelector('.folder-status').textContent, /cannot contain itself/)
  await key(child.id, 'Delete')
  assert.equal(group().count, 1)
  await key(parent.id, 'z', controls)
  assert.equal(group().count, 2)
  assert.equal(JSON.parse(window.localStorage.getItem(storage))[0].links.length, 2)
  assert.equal(desk.documents.save(), before)
  assert.equal(desk.history.size, history)
  desk.project.addMidiTrack()
  await settle()
  assert.equal(group().children[0].count, 2)
})

test('Song folders retain a non-Studio shortcut, aliases, descriptions and starting selection through Undo and Open', async t => {
  const { desk, tree, group, key, edit, act, expand, settle } = await page(t)
  const before = desk.documents.save()
  await key('~shared', 'n', create)
  await edit('In this song')
  const id = group('shared').children[0].id
  await expand('1/controls')
  await key('1#pan', 'c', controls)
  await key(id, 'v', controls)
  const link = group('shared').children[0].children[0]
  assert.equal(link.field.key, 'pan')
  assert.ok(desk.history.undo())
  await settle()
  assert.equal(group('shared').children[0].count, 0)
  assert.ok(desk.history.redo())
  await settle()
  await expand(id)
  await key(link.id, 'F2')
  await edit('Stage left')
  await key(id, 'F10', { shiftKey: true })
  await act('Edit description')
  await edit('Monitor cues')
  await key(id, 'F10', { shiftKey: true })
  await act('Open first in this song')
  const saved = desk.documents.save()
  const folder = JSON.parse(saved).settings.explorerFolders[0]
  assert.equal(folder.start, true)
  assert.equal(folder.links[0].alias, 'Stage left')
  assert.equal(folder.note, 'Monitor cues')
  desk.documents.load(before)
  await settle()
  assert.equal(group('shared').count, 0)
  desk.documents.load(saved)
  await settle()
  assert.equal(tree.selected, id)
  assert.equal(group('shared').children[0].children[0].label, 'Stage left')
  assert.equal(desk.documents.save(), saved)
  await key(id, 'F10', { shiftKey: true })
  await act('Keep in My folders')
  assert.equal(group().children[0].children[0].label, 'Stage left')
  assert.equal(desk.documents.save(), saved)
})

test('Explorer drags sibling selections, reorders shortcuts, searches for more and copies folders across roots', async t => {
  const { desk, window, group, item, key, edit, act, expand, choose, settle, view } = await page(t)
  const before = desk.documents.save()
  await key('~mine', 'n', create)
  await edit('Mix')
  const id = group().children[0].id
  await expand('1/controls')
  await choose('1#mute')
  const target = (await item('1#solo')).querySelector('.row')
  target.dispatchEvent(new window.MouseEvent('click', { bubbles: true, composed: true, shiftKey: true }))
  await settle()
  assert.match(view.querySelector('.folder-status').textContent, /2 selected/)
  const dataTransfer = { types: ['text/plain'], setData() {} }
  const drag = (element, type) => {
    const event = new window.Event(type, { bubbles: true, composed: true, cancelable: true })
    element.dispatchEvent(Object.assign(event, { dataTransfer }))
    return event.defaultPrevented
  }
  const destination = (await item(id)).querySelector('.row')
  drag(target, 'dragstart')
  assert.ok(drag(destination, 'dragover'))
  assert.equal(dataTransfer.dropEffect, 'copy')
  assert.ok(drag(destination, 'drop'))
  await settle()
  const folder = () => group().children[0]
  const keys = () => Array.from(folder().children, row => row.field.key)
  assert.deepEqual(keys(), ['mute', 'solo'])
  await expand(id)
  await key(folder().children[1].id, 'F10', { shiftKey: true })
  await act('Move up')
  assert.deepEqual(keys(), ['solo', 'mute'])
  await choose(id)
  Array.from(view.querySelectorAll('.folder-bar button')).find(button => button.textContent === 'Add settings').click()
  await settle()
  const search = view.querySelector('.folder-picker search-field').shadowRoot.querySelector('input')
  search.value = 'MIDI 1 Pan'
  search.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
  await settle()
  const option = view.querySelector('.folder-options button[data-id="1#pan"]')
  assert.ok(option)
  option.click()
  await settle()
  assert.deepEqual(keys(), ['solo', 'mute', 'pan'])
  assert.equal(before, desk.documents.save())
  await key(id, 'F10', { shiftKey: true })
  await act('Copy to song')
  assert.equal(group('shared').children[0].count, 3)
  assert.equal(folder().count, 3)
})

test('Explorer leaves a damaged personal library intact and exports session edits without writing song data', async t => {
  const { desk, window, group, view, key, edit, act } = await page(t, win => win.localStorage.setItem(storage, '{'))
  const before = desk.documents.save()
  await key('~mine', 'n', create)
  await edit('Keep working')
  assert.equal(window.localStorage.getItem(storage), '{')
  assert.equal(group().children[0].label, 'Keep working')
  assert.match(view.querySelector('.folder-owner').textContent, /session only/i)
  let exported
  window.URL.createObjectURL = blob => { exported = blob; return 'blob:folders' }
  window.HTMLAnchorElement.prototype.click = () => {}
  await key('~mine', 'F10', { shiftKey: true })
  await act('Export folders')
  assert.ok(exported.size > 0)
  assert.equal(desk.documents.save(), before)
})

test('Imported folders merge by copy, with independent IDs and rejection of cyclic input', async t => {
  const { desk, window, group, view, key, edit, settle } = await page(t)
  const before = desk.documents.save()
  await key('~mine', 'n', create)
  await edit('Mix')
  const file = view.querySelector('input[type=file][accept=".json"]')
  const importFile = async folders => {
    const text = JSON.stringify({ folders })
    Object.defineProperty(file, 'files', { value: [{ size: text.length, text: async () => text }], configurable: true })
    file.dispatchEvent(new window.Event('change'))
    await settle()
  }
  const folder = { id: 'a', name: 'Mix', note: '', parent: '', links: [{ key: 'music_1_2pan', alias: 'Position' }] }
  await importFile([folder])
  const imported = group().children[1]
  assert.notEqual(imported.id, '~mine/a')
  assert.equal(imported.label, 'Mix (2)')
  assert.equal(imported.children[0].label, 'Position')
  assert.equal(imported.children[0].field.key, 'pan')
  await importFile([{ ...folder, parent: 'a' }])
  assert.match(view.querySelector('.folder-status').textContent, /Could not import/)
  assert.equal(group().count, 2)
  assert.equal(desk.documents.save(), before)
})

test('Explorer respects rebound creation and moves links within one library without replacing duplicate aliases', async t => {
  const { desk, group, window, key, edit, expand, view } = await page(t, win => {
    win.localStorage.setItem(flat, JSON.stringify([
      ['folder/First', ['1#pan', '1#solo']],
      ['folder/Second', ['1#pan']],
    ]))
  })
  const before = desk.documents.save()
  assert.equal(desk.controls.devices.explorer.assign('create', 'F4'), '')
  await key('~mine', 'F4')
  await edit('Third')
  const [first, second, third] = group().children
  assert.equal(third.label, 'Third')
  await expand(first.id)
  const pan = first.children[0]
  await key(pan.id, 'F2')
  await edit('Left')
  await key(pan.id, 'x', controls)
  await key(second.id, 'v', controls)
  assert.match(view.querySelector('.folder-status').textContent, /already exists/)
  assert.equal(group().children[0].children[0].label, 'Left')
  await key(third.id, 'v', controls)
  assert.equal(group().children[0].children.length, 1)
  assert.equal(group().children[2].children[0].label, 'Left')
  const folders = JSON.parse(window.localStorage.getItem(storage))
  assert.equal(folders[2].links[0].alias, 'Left')
  assert.equal(desk.documents.save(), before)
})

test('Multiple panels follow song folder edits, keep frozen favorites, and close only the song panel on Swap back', async t => {
  const { desk, view, group, key, edit, act, expand, settle, choose } = await page(t)
  const { shell, project, desktop, documents } = desk
  const panel = () => [...shell.shadowRoot.querySelectorAll('music-folder-panel')]
  const open = async id => {
    await key(id,'F10',{shiftKey:true})
    await act('Open in new window')
    assert.ok(desktop.isOpen('explorer'))
  }
  await key('~shared','n',create)
  await edit('Lead')
  const folder = group('shared').children[0].id
  await expand('1/controls')
  await key('1#pan','c',controls)
  await key(folder,'v',controls)
  await open(folder)
  const [song] = panel()
  assert.equal(song.shadowRoot.querySelectorAll('.field').length, 1)
  await key('1#volume','c',controls)
  await key(folder,'v',controls)
  assert.equal(song.shadowRoot.querySelectorAll('.field').length, 2)
  await choose('1#pan')
  view.querySelector('[aria-label^="Pin "]').click()
  await settle()
  await open('~favorites')
  const pins = panel().find(node=>node !== song)
  assert.ok(pins)
  await choose('1#pan')
  view.querySelector('[aria-label^="Unpin "]').click()
  await settle()
  assert.equal(group('favorites').count, 0)
  assert.equal(pins.shadowRoot.querySelectorAll('.field').length, 1)
  project.sequence.setChannel(1,{pan:31})
  await settle()
  const saved = documents.save()
  documents.clear()
  await settle()
  assert.equal(song.isConnected, false)
  assert.ok(pins.isConnected)
  assert.equal(pins.shadowRoot.querySelectorAll('.field').length, 0)
  documents.revert()
  await settle()
  assert.equal(documents.save(), saved)
  assert.equal(pins.shadowRoot.querySelector('input[type=range]').valueAsNumber,31)
  assert.ok(group('changed').children.some(row=>row.id.endsWith('1%23pan')))
})

test('Frozen Recent and tag panels preserve their original controls when the lists change', async t => {
  const { desk, window, key, act, expand, settle, group } = await page(t, win => {
    win.localStorage.setItem(flat,JSON.stringify([['~recent',['1#pan']],['tag/Red',['1#volume']]]))
  })
  const { shell, project } = desk
  const open = async id => {
    await key(id,'F10',{shiftKey:true})
    await act('Open in new window')
  }
  await expand('~tags')
  await open('~tags/Red')
  await open('~recent')
  window.localStorage.setItem(flat,JSON.stringify([['~recent',['1#mute']]]))
  window.dispatchEvent(new window.StorageEvent('storage',{key:flat}))
  project.sequence.setChannel(1,{pan:34,volume:67})
  await settle()
  assert.equal(group('tags').count,0)
  assert.equal(group('recent').children[0].field.key,'mute')
  const panels = Array.from(shell.shadowRoot.querySelectorAll('music-folder-panel'))
  assert.equal(panels.length,2)
  for (const [path,expected] of [['~recent',34],['~tags/Red',67]]) {
    const panel = panels.find(node=>node.panel.path===path)
    assert.equal(panel.shadowRoot.querySelector('input[type=range]').valueAsNumber,expected)
  }
})

test('A custom panel keeps one instance per folder, follows a new title, restores orientation and closes on deletion', async t => {
  const { desk, view, group, key, edit, act, settle } = await page(t)
  const panels = () => [...desk.shell.shadowRoot.querySelectorAll('music-folder-panel')]
  const open = async id => {
    await key(id, 'F10', { shiftKey:true })
    await act('Open in new window')
    assert.equal(panels().length, 1)
    return panels()[0]
  }
  const saved = desk.documents.save()
  await key('~mine', 'n', create)
  await edit('First')
  const id = group().children[0].id
  const panel = await open(id)
  assert.equal(await open(id), panel)
  panel.shadowRoot.querySelector('nav button:last-child').click()
  await settle()
  assert.ok(panel.shadowRoot.querySelector('.across'))
  await key(id,'F2')
  await edit('Revised')
  assert.equal(panel.closest('desktop-window').heading, 'Revised')
  await key(panel.closest('desktop-window').shadowRoot.querySelector('.handle'),'Escape')
  assert.equal(panels().length,0)
  const again = await open(id)
  assert.ok(again.shadowRoot.querySelector('.across'))
  await key(id, 'Delete')
  await settle()
  assert.equal(panels().length,0)
  assert.equal(view.querySelector('tree-view').isConnected,true)
  assert.equal(desk.documents.save(),saved)
})
