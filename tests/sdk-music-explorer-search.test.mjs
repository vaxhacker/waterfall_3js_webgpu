// Search, organization and following tags must leave the playing song alone.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'

async function browse(t) {
  const { window, desk, errors } = musicDesk(t)
  const { shell, project, history } = desk
  window.Element.prototype.checkVisibility ??= function () { return this.isConnected }
  project.addMidiTrack()
  project.addMidiTrack()
  project.sequence.renameChannel(2, 'Café rhythm')
  // Commit the track setup before measuring browsing and organization.
  history.look()
  const saved = desk.documents.save()
  const size = history.size
  const settle = async () => {
    await shell.updateComplete
    await new Promise(done => setTimeout(done))
    await shell.updateComplete
    assert.deepEqual(errors.map(e => e.message), [])
  }
  await desk.launcher.open('explorer')
  await settle()
  const view = shell.shadowRoot.querySelector('music-explorer').shadowRoot
  const tree = () => view.querySelector('tree-view')
  const type = (input, value) => {
    input.value = value
    input.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
  }
  const search = async value => {
    const input = view.querySelector('search-field').shadowRoot.querySelector('input')
    type(input, value)
    await settle()
    return input
  }
  const click = async target => {
    assert.ok(target)
    target.click()
    await settle()
  }
  const choose = async id => {
    const item = await tree().showNode(id)
    assert.ok(item, id)
    await click(item.querySelector('.row'))
  }
  const tag = async name => {
    if (!view.querySelector('tag-editor')) await click(view.querySelector('button[aria-label^="Tags for "]'))
    const editor = view.querySelector('tag-editor').shadowRoot
    type(editor.querySelector('input'), name)
    editor.querySelector('form').dispatchEvent(new window.Event('submit', { cancelable: true }))
    await settle()
  }
  const unchanged = () => {
    assert.equal(history.size, size)
    assert.equal(desk.documents.save(), saved)
    assert.equal(desk.transport.playing, false)
    assert.equal(desk.desktop.isOpen('midi'), false)
  }
  return { view, window, tree, click, search, choose, settle, tag, unchanged }
}

test('Song search matches owner paths, addresses, options, tags and folded accents without editing', async t => {
  const { tree, search, tag, view, window, settle, unchanged } = await browse(t)
  await search('cafe and rhythm pan')
  assert.equal(tree().selected, '2#pan')
  assert.equal(tree().nodes.find(node => node.id === '2').count, 1)
  await search('modulation/lfo/B#rateB')
  assert.equal(tree().selected, 'modulation/lfo/B#rateB')
  await search('LFO D Brownian')
  assert.equal(tree().selected, 'modulation/lfo/D#shapeD')
  await tag('  Pan   rows  ')
  await search('pan')
  assert.equal(tree().selected, 'modulation/lfo/D#shapeD', 'a whole word in a personal tag wins')
  await search('pan rows')
  assert.equal(tree().selected, '~tags/Pan%20rows')
  const input = await search('nonexistent field qzzvx')
  assert.match(view.textContent, /No matching controls/)
  input.dispatchEvent(new window.KeyboardEvent('keydown', {
    key: 'Escape', bubbles: true, composed: true, cancelable: true,
  }))
  await settle()
  assert.equal(input.value, '')
  assert.ok(tree().nodes.some(node => node.id === '~tags'))
  unchanged()
})

test('Tags filter by union, merge without duplicates, rename and delete across tracks', async t => {
  const { tree, search, choose, tag, view, window, click, settle, unchanged } = await browse(t)
  await search('MIDI 1 Pan')
  await tag('Movement')
  await tag('Studio / A')
  await search('MIDI 2 Pan')
  await tag('movement')
  await search('LFO B rate')
  await tag('Studio / A')
  await search('')
  await choose('~tags')
  const shelf = () => view.querySelector('tag-shelf').shadowRoot
  const filters = () => shelf().querySelector('tag-filters').shadowRoot
  const button = key => filters().querySelector('[data-key="' + key + '"]')
  await click(button('movement'))
  assert.match(view.textContent, /2 settings with the chosen tags/)
  await click(button('studio / a'))
  assert.match(view.textContent, /3 settings with the chosen tags/)
  await click(filters().querySelector('button.clear'))
  assert.equal(tree().selected, '~tags')
  await click(shelf().querySelector('button[slot="actions"]'))
  const manager = () => shelf().querySelector('tag-manager').shadowRoot
  const rename = async (from, to) => {
    const input = manager().querySelector('input[aria-label="Rename ' + from + '"]')
    input.value = to
    input.dispatchEvent(new window.Event('change', { bubbles: true }))
    await settle()
  }
  await rename('Studio / A', 'movement')
  assert.equal(manager().querySelectorAll('li').length, 1)
  assert.match(manager().textContent, /3 settings/)
  await rename('Movement', 'Pan #1 / Live')
  await click(manager().querySelector('button[aria-label="Delete Pan #1 / Live"]'))
  assert.match(manager().textContent, /Delete\?/)
  await click(manager().querySelector('button[aria-label^="Delete Pan #1 / Live from"]'))
  assert.equal(tree().nodes.find(node => node.id === '~tags').count, 0)
  unchanged()
})

test('Pins and tag chips use the original address even in another collection', async t => {
  const { tree, search, view, window, click, settle, tag, unchanged } = await browse(t)
  await search('MIDI 2 Pan')
  await click(view.querySelector('button[aria-label^="Pin "]'))
  assert.ok(tree().nodes.some(node => node.id === '~favorites'), 'a new bookmark updates the current matches')
  await tag('Live')
  const editor = view.querySelector('tag-editor').shadowRoot
  editor.querySelector('input').dispatchEvent(new window.KeyboardEvent('keydown', {
    key: 'Escape', bubbles: true, composed: true, cancelable: true,
  }))
  await settle()
  assert.equal(view.querySelector('tag-editor'), null)
  assert.match(view.activeElement.getAttribute('aria-label'), /^Tags for /)
  await click(view.querySelector('tag-chips').shadowRoot.querySelector('button'))
  assert.equal(tree().selected, '~tags/Live')
  const row = tree().nodes.find(node => node.id === '~tags').children[0].children[0]
  assert.equal(decodeURIComponent(row.id.split('/').at(-1)), '2#pan')
  const item = await tree().showNode(row.id)
  await click(item.querySelector('.row'))
  await click(view.querySelector('button[aria-label^="Unpin "]'))
  assert.equal(tree().nodes.find(node => node.id === '~favorites').count, 0)
  await click(view.querySelector('button[aria-label^="Tags for "]'))
  const chips = view.querySelector('tag-editor').shadowRoot.querySelector('tag-chips[removable]')
  await click(chips.shadowRoot.querySelector('button'))
  assert.equal(tree().nodes.find(node => node.id === '~tags').count, 0)
  unchanged()
})

test('A missing effect has one preview per strip and never changes the song by opening', async t => {
  const { desk, api, errors, window } = musicDesk(t)
  const { project, desktop, shell, documents } = desk
  const bus = project.addAudioTrack()
  const settle = async () => {
    await shell.updateComplete
    await new Promise(done => setTimeout(done))
    assert.deepEqual(errors.map(error => error.message), [])
  }
  window.Element.prototype.checkVisibility ??= function () { return this.isConnected }
  await desktop.open('explorer')
  await settle()
  const saved = documents.save()
  const view = shell.shadowRoot.querySelector('music-explorer').shadowRoot
  const input = view.querySelector('search-field').shadowRoot.querySelector('input')
  const search = async value => {
    input.value = value
    input.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
    await settle()
  }
  const tree = view.querySelector('tree-view')
  const matching = () => tree.nodes.find(item=>item.id===bus).children
  const previews = () => matching().filter(item=>item.preview==='strip:Gate')
  const scans = t.mock.method(api.insertOwners, Symbol.iterator)
  await search(api.deviceKeys(bus).audioGateThreshold)
  assert.equal(previews().length, 1)
  assert.equal(tree.nodes.length, 1, 'only the addressed strip offers that missing Gate')
  assert.equal(scans.mock.callCount(), 0, 'a cold preview search must not walk unrelated insert banks')
  scans.mock.restore()
  await search('Audio 1 Gate threshold')
  assert.equal(previews().length, 1, 'the path and a setting can supply different words')
  await search('Audio 1 Gate threshold release')
  assert.equal(tree.nodes.some(track => track.children?.some(row => row.preview === 'strip:Gate')), false,
    'different settings cannot supply different words for the same preview')
  await search('Gate')
  assert.equal(previews().length,1)
  const row = await tree.showNode(previews()[0].id)
  row.querySelector('.row').click()
  await settle()
  assert.equal(desktop.isOpen('mixer'),false)
  assert.equal(view.querySelectorAll('article .control').length,0)
  assert.equal(row.querySelectorAll('.action button').length,1)
  row.querySelector('.action button').click()
  await settle()
  const mixer = shell.shadowRoot.querySelector('sound-mixer')
  assert.ok(mixer)
  const opener = mixer.shadowRoot.querySelector('music-add-device')
  assert.equal(opener?.open,true)
  assert.equal(opener.shadowRoot.querySelector('music-device-browser').at,'strip:Gate')
  assert.equal(documents.save(),saved)
  assert.equal(desktop.isOpen('midi'),false)
  opener.close()
  api.addStripDevice(project,bus,'strip:Gate')
  await settle()
  assert.equal(previews().length,0)
  assert.ok(matching().some(item=>item.device?.entry.key==='strip:Gate' && item.children.length))
})

test('Scoped results show the matching lane and All results restores every bank, then the prior place', async t => {
  const { view, tree, choose, click, search, unchanged } = await browse(t)
  await choose('2')
  const folders = t.mock.method(view.host.library, 'folders')
  await search('LFO D rate')
  await search('LFO rate')
  const results = tree().nodes
  await choose('modulation/lfo/B')
  assert.ok(tree().nodes === results, 'changing scope reuses the filtered tree')
  const visible = () => Array.from(view.querySelectorAll('article .control'),node=>node.dataset.id)
  assert.ok(visible().includes('modulation/lfo/B#rateB'))
  assert.ok(visible().every(id => id.startsWith('modulation/lfo/B')))
  await click([...view.querySelectorAll('nav button')].find(button=>button.textContent==='All results'))
  for (const lane of 'ABCD') assert.ok(visible().includes('modulation/lfo/'+lane+'#rate'+lane))
  assert.ok(tree().nodes === results, 'returning to All results reuses the filtered tree')
  assert.equal(folders.mock.callCount(), 0, 'typing and browsing reuse the resolved shortcuts')
  folders.mock.restore()
  await search('')
  assert.equal(tree().selected,'2')
  unchanged()
})
