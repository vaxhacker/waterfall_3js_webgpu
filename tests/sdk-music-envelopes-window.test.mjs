// The window of Envelope Factory on a real desk: one row per envelope, the Map gesture and
// what a row says about the dials it moves.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'

function descendants(root, selector) {
  return [
    ...(root.shadowRoot ? descendants(root.shadowRoot, selector) : []),
    ...Array.from(root.children).flatMap(el => [
      ...(el.matches(selector) ? [el] : []),
      ...descendants(el, selector),
    ]),
  ]
}

test('a row maps its envelope to a dial, shows it there, and lets it go again', async t => {
  const { desk, errors } = musicDesk(t)
  const { desktop, project, sequence, shell } = desk
  const pan = `audioMix${project.addAudioTrack()}Pan`
  const settle = async () => {
    for (let i = 0; i < 4; i++) await new Promise(done => setTimeout(done))
    await shell.updateComplete
  }
  await desktop.open('envelopes')
  await settle()
  const [view] = descendants(shell, 'music-envelopes')
  const rows = () => [...view.shadowRoot.querySelectorAll('.row')]
  const named = (row, name) => row.querySelector(`[aria-label="${name}"]`)
  assert.equal(rows().length, 8)
  assert.equal(new Set(rows().map(row => row.getAttribute('style'))).size, 8, 'Every row has its own color')
  // No row is empty to start with, and none of them explains itself.
  assert.ok(rows().every(row => row.querySelector('music-dropdown').text))

  let map
  shell.addEventListener('map-sidechain', event => { map = event.detail })
  named(rows()[0], 'Map Envelope 1').click()
  assert.deepEqual([map.lane, map.name], [64, 'Envelope 1'])
  map.connect(pan)
  await settle()
  assert.equal(project.settings.chainLanes[pan], 64)
  assert.equal(rows()[0].querySelectorAll('.target').length, 1)
  assert.equal(rows().slice(1).flatMap(row => [...row.querySelectorAll('.target')]).length, 0)
  const edit = rows()[0].querySelector('.target button')
  assert.match(edit.textContent, /→/, 'both ends of its travel')
  edit.click()
  await settle()
  assert.ok(rows()[0].querySelector('sidechain-fields'))

  // Another row can take the same dial over. It then shows up there and nowhere else.
  named(rows()[4], 'Map Follower 1').click()
  map.connect(pan)
  await settle()
  assert.deepEqual(rows().map(row => row.querySelectorAll('.target').length), [0, 0, 0, 0, 1, 0, 0, 0])
  rows()[4].querySelector('.target .remove').click()
  await settle()
  assert.equal((project.settings.routes[pan] ?? 0) & 16, 0)
  assert.equal(view.shadowRoot.querySelectorAll('.target').length, 0)

  named(rows()[1], 'Shape Envelope 2').click()
  await settle()
  const dials = [...rows()[1].querySelectorAll('panel-dial')]
  // Velocity only belongs to notes, and this one starts on the bar.
  assert.deepEqual(dials.map(dial => dial.dataset.key), ['attack', 'hold', 'decay', 'sustain', 'release', 'curve'])
  dials[0].dispatchEvent(new view.ownerDocument.defaultView.CustomEvent('dial-input', { detail: 1000 }))
  await settle()
  assert.equal(sequence.envelopes.shapes[1].attack, 5000)
  desktop.close('envelopes')
  await settle()
  assert.deepEqual(errors, [])
})

test('a row assigns a control from the devices of the song, and the dial takes its color', async t => {
  const { desk, errors } = musicDesk(t)
  const { desktop, project, shell } = desk
  // JSDOM has no layout. The menu asks whether it can be seen.
  shell.ownerDocument.defaultView.Element.prototype.checkVisibility = () => true
  const settle = async () => {
    for (let i = 0; i < 4; i++) await new Promise(done => setTimeout(done))
    await shell.updateComplete
  }
  await desktop.open('envelopes')
  await settle()
  const [view] = descendants(shell, 'music-envelopes')
  const row = i => view.shadowRoot.querySelectorAll('.row')[i]
  const press = async (i, name) => {
    row(i).querySelector(`[aria-label="${name}"]`).click()
    await settle()
  }
  const lists = () => [...descendants(shell, 'parameter-picker')[0].shadowRoot.querySelectorAll('.browse > div')]
    .map(list => [...list.querySelectorAll('button')])
  const choose = async () => {
    lists()[0].find(button => button.textContent.trim() === 'Return A · Echo').click()
    await settle()
    lists()[1][0].click()
    await settle()
  }
  const moved = lane => Object.keys(project.settings.chainLanes)
    .filter(key => (project.settings.routes[key] ?? 0) & 16 && project.settings.chainLanes[key] === lane)

  await press(0, 'Assign Envelope 1')
  await choose()
  assert.equal(descendants(shell, 'parameter-picker').length, 0, 'one press assigns it and closes the menu')
  const [key, ...more] = moved(64)
  assert.ok(key)
  assert.equal(more.length, 0)
  assert.equal(row(0).querySelectorAll('.target').length, 1)

  // A dial takes one source. The menu of another row says which one it would replace.
  await press(4, 'Assign Follower 1')
  lists()[0].find(button => button.textContent.trim() === 'Return A · Echo').click()
  await settle()
  assert.match(lists()[1][0].textContent, /Move from Envelope 1/)
  lists()[1][0].click()
  await settle()
  assert.deepEqual([moved(64), moved(68)], [[], [key]])
  assert.deepEqual([0, 4].map(i => row(i).querySelectorAll('.target').length), [0, 1])

  // Both ends have one color: the row, and the SC socket of the dial.
  const tint = row(4).getAttribute('style').split(':')[1]
  assert.equal(shell.style.getPropertyValue('--sc-source-68'), tint)
  const routes = shell.ownerDocument.createElement('parameter-routes')
  Object.assign(routes, { param: key, label: 'Dial', mask: 16, sources: project.settings })
  view.shadowRoot.append(routes)
  await routes.updateComplete
  const socket = () => routes.shadowRoot.querySelector('[data-bit="16"]').getAttribute('style')
  assert.match(socket(), /--sc-source-68/)
  // Another source keeps the socket lit, so only its color can tell.
  routes.sources = { ...project.settings, chainLanes: { ...project.settings.chainLanes, [key]: 65 } }
  await routes.updateComplete
  assert.match(socket(), /--sc-source-65/)
  routes.remove()
  await press(4, 'Assign Follower 1')
  await press(4, 'Assign Follower 1')
  assert.equal(descendants(shell, 'parameter-picker').length, 0, 'the button closes its menu again')
  assert.deepEqual(errors, [])
})
